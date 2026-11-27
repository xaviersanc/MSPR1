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
// - le jeton est opaque : on ne lit jamais son contenu, on le renvoie tel quel (Bearer) ;
// - l'identité vient toujours du serveur (GET /api/session), jamais d'une donnée locale ;
// - aucun message technique n'est affiché : chaque erreur porte un `code` que l'écran traduit.
import * as demoBackend from './demoBackend';
import { ApiError } from './errors';

export { ApiError };

const TOKEN_KEY = 'pulse.accessToken';
const NETWORK_ERROR = 'NETWORK_ERROR';

// ------------------------------------------------------------------ jeton
// sessionStorage : le jeton disparaît à la fermeture de l'onglet (choix à valider avec M1,
// voir la revue). Accès protégé pour le rendu serveur, où `window` n'existe pas.
function readToken() {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(TOKEN_KEY);
}
function writeToken(token) {
  window.sessionStorage.setItem(TOKEN_KEY, token);
}
function clearToken() {
  if (typeof window !== 'undefined') window.sessionStorage.removeItem(TOKEN_KEY);
}

// ------------------------------------------------------------------ requêtes
async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = readToken();
    if (!token) throw new ApiError(401, 'AUTH_INVALID_TOKEN', 'Session absente.');
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
  } catch {
    throw new ApiError(0, NETWORK_ERROR, 'Réseau indisponible.');
  }

  const data = await res.json().catch(() => null);
  if (res.ok) return data;

  // Réponse d'erreur : on ne garde que le code (le message serveur n'est jamais affiché).
  const code = data && typeof data.code === 'string' ? data.code : `HTTP_${res.status}`;
  if (res.status === 401 && auth) clearToken();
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
  hasToken: () => Boolean(readToken()),

  // Connexion. Renvoie l'identité ; le jeton est rangé ici et nulle part ailleurs.
  async login(email, password) {
    const data = await request('/api/session', { method: 'POST', body: { email, password }, auth: false });
    const identity = parseIdentity(data);
    if (typeof data.accessToken !== 'string' || !data.accessToken) {
      throw new ApiError(503, 'AUTH_SERVICE_UNAVAILABLE', 'Réponse inattendue.');
    }
    writeToken(data.accessToken);
    return identity;
  },

  // Identité courante, revalidée par le serveur à chaque chargement de page.
  async current() {
    return parseIdentity(await request('/api/session'));
  },

  // HAC-API-001 ne prévoit pas de route de déconnexion : PULSE oublie le jeton.
  logout() {
    clearToken();
  },
};

// ------------------------------------------------------------------ données métier
// Chaque fonction redemande l'identité au serveur : c'est le serveur (ici M1) qui dit qui
// est connecté. Le faux backend range ensuite les données sous cet identifiant.
async function asCurrentUser(fn) {
  const identity = await session.current();
  return fn(identity.userId);
}

export const preferences = {
  get: () => asCurrentUser((uid) => demoBackend.getPreferences(uid)),
  update: (changes) => asCurrentUser((uid) => demoBackend.updatePreferences(uid, changes)),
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
