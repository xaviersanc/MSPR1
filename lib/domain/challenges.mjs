// Défis côté utilisateur (F4, US-CHAL-01 à 05).
// Sources : HAC-PROD-001 §6.4 (RG-CHAL), HAC-ACC-001 ACC-CHAL-01 à 08, REC-08, REC-09, REC-S3 à S5.
// Module pur, sans Next.js ni Supabase : le stockage est injecté.
//
// - Tous les défis sont consultables, quel que soit leur statut (UPCOMING et CLOSED compris).
// - Le STATUT stocké fait foi, jamais les dates (hypothèse H5, docs/01-prise-en-charge.md).
// - Rejoindre : seulement si OPEN (RG-CHAL-03, 04) ; une seule participation ACTIVE par défi
//   (RG-CHAL-05), garantie aussi en base par un index unique partiel.
// - Quitter : la participation passe à LEFT (RG-CHAL-07).
// - Après LEFT, rejoindre crée une NOUVELLE participation, la LEFT est conservée
//   (décision du 2026-11-27, docs/decisions.md).
// - COMPLETED n'est jamais créé par l'application (hypothèse H6).
import { HttpError } from '../errors.js';

export const challengeErrors = {
  notFound: () => new HttpError(404, 'CHALLENGE_NOT_FOUND', 'Défi introuvable.'),
  upcoming: () => new HttpError(409, 'CHALLENGE_UPCOMING', "Ce défi n'est pas encore ouvert aux inscriptions."),
  closed: () => new HttpError(409, 'CHALLENGE_CLOSED', "Ce défi est terminé : on ne peut plus le rejoindre."),
  alreadyJoined: () => new HttpError(409, 'ALREADY_JOINED', 'Vous participez déjà à ce défi.'),
  notParticipating: () => new HttpError(409, 'NOT_PARTICIPATING', 'Aucune participation en cours à ce défi.'),
};

// Participation à retenir pour un défi : la plus récente (le dépôt les renvoie dans l'ordre
// de création). Après LEFT puis nouvelle inscription, c'est la nouvelle, ACTIVE.
export function latestParticipation(participations, challengeId) {
  return participations.filter((p) => p.challengeId === challengeId).at(-1) ?? null;
}

// Raison du refus d'inscription, ou null si l'inscription est possible.
export function joinRefusal(challenge, current) {
  if (challenge.status === 'UPCOMING') return challengeErrors.upcoming();
  if (challenge.status !== 'OPEN') return challengeErrors.closed();
  if (current?.status === 'ACTIVE') return challengeErrors.alreadyJoined();
  return null;
}

// Service métier. `identity` vient TOUJOURS du jeton validé (withAuth).
//
// repository :
//   listChallenges()                                → défis (sans aucune donnée de participant)
//   getChallenge(challengeId)                       → défi ou null
//   listParticipations(userId)                      → participations de l'utilisateur, ordre de création
//   createParticipation(userId, challengeId)        → participation ACTIVE créée, ou null si une
//                                                     participation ACTIVE existe déjà (index unique)
//   leaveParticipation(userId, participationId)     → participation passée à LEFT, ou null si elle
//                                                     n'était plus ACTIVE
export function createChallengeService({ repository }) {
  async function find(challengeId) {
    const challenge = typeof challengeId === 'string' && challengeId ? await repository.getChallenge(challengeId) : null;
    if (!challenge) throw challengeErrors.notFound();
    return challenge;
  }

  return {
    // US-CHAL-01 : liste, chacun avec la participation la plus récente de la personne connectée.
    async list(identity) {
      const [challenges, mine] = await Promise.all([
        repository.listChallenges(),
        repository.listParticipations(identity.userId),
      ]);
      return challenges.map((c) => ({ ...c, myParticipation: latestParticipation(mine, c.challengeId) }));
    },

    // US-CHAL-02 : détail, consultable quel que soit le statut.
    async get(identity, challengeId) {
      const challenge = await find(challengeId);
      const mine = await repository.listParticipations(identity.userId);
      return { ...challenge, myParticipation: latestParticipation(mine, challenge.challengeId) };
    },

    // US-CHAL-03 : rejoindre. Répéter l'action ne crée jamais de doublon : la seconde
    // tentative reçoit ALREADY_JOINED, même si les deux arrivent en même temps (index unique).
    async join(identity, challengeId) {
      const challenge = await find(challengeId);
      const mine = await repository.listParticipations(identity.userId);
      const refusal = joinRefusal(challenge, latestParticipation(mine, challenge.challengeId));
      if (refusal) throw refusal;
      const created = await repository.createParticipation(identity.userId, challenge.challengeId);
      if (!created) throw challengeErrors.alreadyJoined();
      return created;
    },

    // US-CHAL-04 : quitter → LEFT.
    async leave(identity, challengeId) {
      const challenge = await find(challengeId);
      const mine = await repository.listParticipations(identity.userId);
      const current = latestParticipation(mine, challenge.challengeId);
      if (current?.status !== 'ACTIVE') throw challengeErrors.notParticipating();
      const left = await repository.leaveParticipation(identity.userId, current.participationId);
      if (!left) throw challengeErrors.notParticipating();
      return left;
    },
  };
}

// Stockage en mémoire, pour les tests (même interface que le dépôt Supabase).
// `participations` : au format API, chacune avec son userId (comme HAC-DATA-001).
export function createInMemoryChallengeRepository({ challenges = [], participations = [] } = {}, { today = () => '2026-12-04' } = {}) {
  const chl = structuredClone(challenges);
  const parts = structuredClone(participations);
  let seq = 0;
  const strip = ({ userId: _u, ...p }) => structuredClone(p);
  return {
    async listChallenges() {
      return structuredClone(chl);
    },
    async getChallenge(challengeId) {
      const c = chl.find((x) => x.challengeId === challengeId);
      return c ? structuredClone(c) : null;
    },
    async listParticipations(userId) {
      return parts.filter((p) => p.userId === userId).map(strip);
    },
    async createParticipation(userId, challengeId) {
      // Équivalent de l'index unique partiel participations_one_active_per_user_challenge.
      if (parts.some((p) => p.userId === userId && p.challengeId === challengeId && p.status === 'ACTIVE')) return null;
      const row = { participationId: `part-new-${++seq}`, challengeId, joinedAt: today(), progressValue: 0, status: 'ACTIVE', userId };
      parts.push(row);
      return strip(row);
    },
    async leaveParticipation(userId, participationId) {
      const p = parts.find((x) => x.userId === userId && x.participationId === participationId && x.status === 'ACTIVE');
      if (!p) return null;
      p.status = 'LEFT';
      return strip(p);
    },
    // Pour les tests : toutes les lignes, userId compris.
    dump: () => structuredClone(parts),
  };
}
