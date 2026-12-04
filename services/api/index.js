// services/api : SEUL point d'appel du backend pour les écrans utilisateur (KAN-71).
// Les composants n'appellent jamais fetch directement : ils passent par les fonctions ci-dessous.
//
// - Connexion et session : vraies routes de M1 (`POST /api/session`, `GET /api/session`), qui
//   passent elles-mêmes par le client du service d'authentification (HAC-API-001).
// - Préférences, objectifs, défis, progression : les API de M2 ne sont pas encore livrées.
//   En attendant, `demoBackend` les simule dans le navigateur avec les mêmes formats
//   (`{ code, message }` en erreur, JSON camelCase). Quand M2 livre, on remplace l'appel au
//   faux backend par un `request(...)` vers la vraie route : les écrans ne changent pas.
//
// Sécurité :
// - le jeton est dans un cookie httpOnly : ce code ne le lit ni ne le stocke jamais ;
// - l'identité vient toujours du serveur (GET /api/session), jamais d'une donnée locale ;
// - aucun message technique n'est affiché : chaque erreur porte un `code` que l'écran traduit.
import * as demoBackend from './demoBackend';
import { ApiError } from './errors';

export { ApiError };

const NETWORK_ERROR = 'NETWORK_ERROR';

// ------------------------------------------------------------------ session (cookie httpOnly)
// Le jeton est dans un cookie httpOnly posé par POST /api/session : le JavaScript ne le voit
// jamais (audit du 27/11). On garde seulement un INDICE non sensible (« une connexion a eu
// lieu dans cet onglet ») pour distinguer « session expirée » de « jamais connecté ».
const HINT_KEY = 'pulse.connected';
const hint = {
  get: () => typeof window !== 'undefined' && window.sessionStorage.getItem(HINT_KEY) === '1',
  set: () => window.sessionStorage.setItem(HINT_KEY, '1'),
  clear: () => { if (typeof window !== 'undefined') window.sessionStorage.removeItem(HINT_KEY); },
};

// ------------------------------------------------------------------ requêtes
async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store', credentials: 'same-origin',
    });
  } catch {
    throw new ApiError(0, NETWORK_ERROR, 'Réseau indisponible.');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (res.ok) return data;

  // Réponse d'erreur : on ne garde que le code (le message serveur n'est jamais affiché).
  const code = data && typeof data.code === 'string' ? data.code : `HTTP_${res.status}`;
  throw new ApiError(res.status, code, 'Erreur');
}

// Contrôle de forme de l'identité renvoyée par le serveur (on ne fait confiance à rien).
function parseIdentity(b) {
  const ok = b && typeof b === 'object'
    && ['userId', 'email', 'displayName'].every((k) => typeof b[k] === 'string' && b[k])
    && ['USER', 'FUNCTIONAL_ADMIN'].includes(b.role)
    && ['ACTIVE', 'DISABLED'].includes(b.accountStatus);
  if (!ok) throw new ApiError(503, 'AUTH_SERVICE_UNAVAILABLE', 'Réponse inattendue.');
  return { userId: b.userId, displayName: b.displayName, role: b.role, accountStatus: b.accountStatus };
}

// ------------------------------------------------------------------ session (M1)
export const session = {
  // Indice : une connexion a eu lieu dans cet onglet (ce n'est PAS une preuve de session).
  wasConnected: () => hint.get(),

  // Connexion. Le serveur pose le cookie ; on ne reçoit que l'identité.
  async login(email, password) {
    const identity = parseIdentity(await request('/api/session', { method: 'POST', body: { email, password } }));
    hint.set();
    return identity;
  },

  // Identité courante, revalidée par le serveur à chaque chargement de page.
  async current() {
    return parseIdentity(await request('/api/session'));
  },

  // Déconnexion : le serveur efface le cookie. On oublie l'indice même si l'appel échoue.
  async logout() {
    hint.clear();
    await request('/api/session', { method: 'DELETE' }).catch(() => {});
  },

  forget: () => hint.clear(),
};

// ------------------------------------------------------------------ données métier
// Chaque fonction redemande l'identité au serveur : c'est le serveur (ici M1) qui dit qui
// est connecté. Le faux backend range ensuite les données sous cet identifiant.
async function asCurrentUser(fn) {
  const identity = await session.current();
  return fn(identity.userId);
}

// Préférences (F2) : vraie route de M2. L'identité vient du cookie de session côté serveur,
// aucun identifiant n'est envoyé.
export const preferences = {
  get: () => request('/api/preferences'),
  update: (changes) => request('/api/preferences', { method: 'PATCH', body: changes }),
};

export const goals = {
  list: () => asCurrentUser((uid) => demoBackend.listGoals(uid)),
  create: (goal) => asCurrentUser((uid) => demoBackend.createGoal(uid, goal)),
  update: (goalId, changes) => asCurrentUser((uid) => demoBackend.updateGoal(uid, goalId, changes)),
  updateProgress: (goalId, currentValue) => asCurrentUser((uid) => demoBackend.updateGoalProgress(uid, goalId, currentValue)),
  suspend: (goalId) => asCurrentUser((uid) => demoBackend.changeGoalStatus(uid, goalId, 'SUSPENDED')),
  close: (goalId) => asCurrentUser((uid) => demoBackend.changeGoalStatus(uid, goalId, 'CLOSED')),
};

export const challenges = {
  // Liste des défis, chacun avec la participation la plus récente de la personne connectée.
  list: () => asCurrentUser((uid) => demoBackend.listChallenges(uid)),
  join: (challengeId) => asCurrentUser((uid) => demoBackend.joinChallenge(uid, challengeId)),
  leave: (challengeId) => asCurrentUser((uid) => demoBackend.leaveChallenge(uid, challengeId)),
};

export const progress = {
  summary: () => asCurrentUser((uid) => demoBackend.progressSummary(uid)),
};

// Indique à l'interface que les données métier sont simulées (bandeau d'information).
export const USING_DEMO_DATA = true;
