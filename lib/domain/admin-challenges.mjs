// Service d'administration des défis (F6 : US-ADM-01 à 03).
// Indépendant du framework : chaque méthode renvoie { status, body } que la route API
// transforme en réponse HTTP, par exemple dans Next.js :
//   const result = await service.createChallenge(identity, await request.json());
//   return Response.json(result.body, { status: result.status });
//
// `identity` est l'identité validée par le service d'authentification (réponse de /me,
// via le client auth de M1) : { userId, role, accountStatus }. Elle ne vient jamais du client.
// Le contrôle de rôle est refait ici en plus de requireRole : défense en profondeur (ACC-SEC-04).
//
// `repository` isole le stockage (Supabase en production, mémoire dans les tests) :
//   list() → défis ; get(id) → défi ou null ; create(data) → défi créé (avec challengeId) ;
//   update(id, data) → défi modifié.

import {
  validateChallenge,
  validateChallengeUpdate,
  isChallengeEditable,
  toAdminChallengeView,
} from './challenge-rules.mjs';

export const ADMIN_ROLE = 'FUNCTIONAL_ADMIN';

// Erreurs au même format que HAC-API-001 : { code, message }, sans détail technique.
const ERRORS = {
  AUTH_REQUIRED: [401, 'Votre session a expiré. Merci de vous reconnecter.'],
  FORBIDDEN: [403, "Cet espace est réservé à l'administration fonctionnelle."],
  NOT_FOUND: [404, "Ce défi n'existe pas."],
  VALIDATION_ERROR: [400, 'Certains champs sont à corriger.'],
  CHALLENGE_CLOSED: [409, "Ce défi est clôturé : il peut être consulté mais plus modifié."],
  INTERNAL_ERROR: [500, 'Une erreur est survenue. Merci de réessayer plus tard.'],
};

function fail(code, details) {
  const [status, message] = ERRORS[code];
  const body = { code, message };
  if (details) body.details = details;
  return { status, body };
}

function ok(status, body) {
  return { status, body };
}

// null si l'accès est autorisé, sinon la réponse d'erreur.
export function checkAdmin(identity) {
  if (!identity || typeof identity.userId !== 'string' || identity.userId === '') return fail('AUTH_REQUIRED');
  if (identity.accountStatus !== undefined && identity.accountStatus !== 'ACTIVE') return fail('FORBIDDEN');
  if (identity.role !== ADMIN_ROLE) return fail('FORBIDDEN');
  return null;
}

export function createAdminChallengeService({ repository, onError = () => {} }) {
  // Toute exception du stockage devient une 500 générique ; `onError` reçoit l'erreur pour
  // un journal serveur, qui ne doit contenir ni mot de passe, ni jeton, ni donnée personnelle.
  async function guarded(identity, action) {
    const denied = checkAdmin(identity);
    if (denied) return denied;
    try {
      return await action();
    } catch (err) {
      onError(err);
      return fail('INTERNAL_ERROR');
    }
  }

  return {
    listChallenges(identity) {
      return guarded(identity, async () => {
        const challenges = await repository.list();
        return ok(200, challenges.map(toAdminChallengeView));
      });
    },

    getChallenge(identity, challengeId) {
      return guarded(identity, async () => {
        const challenge = await repository.get(challengeId);
        if (!challenge) return fail('NOT_FOUND');
        return ok(200, { ...toAdminChallengeView(challenge), editable: isChallengeEditable(challenge) });
      });
    },

    createChallenge(identity, input) {
      return guarded(identity, async () => {
        const result = validateChallenge(input);
        if (!result.ok) return fail('VALIDATION_ERROR', result.errors);
        const created = await repository.create({ ...result.value, createdBy: identity.userId });
        return ok(201, toAdminChallengeView(created));
      });
    },

    updateChallenge(identity, challengeId, patch) {
      return guarded(identity, async () => {
        const existing = await repository.get(challengeId);
        if (!existing) return fail('NOT_FOUND');
        if (!isChallengeEditable(existing)) return fail('CHALLENGE_CLOSED');
        const result = validateChallengeUpdate(existing, patch);
        if (!result.ok) return fail('VALIDATION_ERROR', result.errors);
        const updated = await repository.update(challengeId, result.value);
        return ok(200, toAdminChallengeView(updated));
      });
    },
  };
}

// Stockage en mémoire : tests, et démonstration hors base si besoin.
export function createInMemoryChallengeRepository(initial = []) {
  const rows = new Map(initial.map((c) => [c.challengeId, { ...c }]));
  let next = initial.length + 1;
  const newId = () => {
    let id;
    do id = `chl-${String(next++).padStart(3, '0')}`;
    while (rows.has(id));
    return id;
  };
  return {
    async list() {
      return [...rows.values()].map((c) => ({ ...c }));
    },
    async get(id) {
      const row = rows.get(id);
      return row ? { ...row } : null;
    },
    async create(data) {
      const row = { ...data, challengeId: newId() };
      rows.set(row.challengeId, row);
      return { ...row };
    },
    async update(id, data) {
      const row = { ...rows.get(id), ...data, challengeId: id };
      rows.set(id, row);
      return { ...row };
    },
  };
}
