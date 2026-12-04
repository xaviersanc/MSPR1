// Client du serveur PULSE pour l'application : SEUL endroit qui appelle le réseau (KAN-71).
// Les écrans n'appellent jamais fetch : ils passent par l'objet renvoyé par createApi.
//
// Sécurité :
// - la session est un cookie httpOnly posé par le serveur : ce code ne voit ni ne stocke
//   jamais le jeton (credentials: 'include' laisse le navigateur ou le système le gérer) ;
// - l'identité vient toujours du serveur (GET /api/session), jamais d'une donnée locale ;
// - aucun message technique n'est affiché : chaque erreur porte un `code` que l'écran traduit.
//
// Module sans dépendance React Native : testable avec node:test (fetch injecté).
import * as demoBackend from './demoBackend.js';
import { ApiError } from './errors.js';
import { ROUTES } from './routes.js';

export { ApiError };

const NETWORK_ERROR = 'NETWORK_ERROR';
const ROLES = ['USER', 'FUNCTIONAL_ADMIN'];
const STATUSES = ['ACTIVE', 'DISABLED'];

// Contrôle de forme de l'identité renvoyée par le serveur (on ne fait confiance à rien).
export function parseIdentity(b) {
  const ok = b && typeof b === 'object'
    && ['userId', 'email', 'displayName'].every((k) => typeof b[k] === 'string' && b[k])
    && ROLES.includes(b.role)
    && STATUSES.includes(b.accountStatus);
  if (!ok) throw new ApiError(503, 'AUTH_SERVICE_UNAVAILABLE', 'Réponse inattendue.');
  return { userId: b.userId, displayName: b.displayName, role: b.role, accountStatus: b.accountStatus };
}

export function createApi({ baseUrl = '', fetchImpl = (...args) => fetch(...args), dataSource = 'demo', liveFeatures = [], timeoutMs = 10000 } = {}) {
  const root = baseUrl.replace(/\/+$/, '');

  async function request(path, { method = 'GET', body } = {}) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    let res;
    let timer;
    try {
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
      });
      res = await Promise.race([
        fetchImpl(`${root}${path}`, {
          method,
          headers,
          body: body === undefined ? undefined : JSON.stringify(body),
          credentials: 'include',
          cache: 'no-store',
        }),
        timeout,
      ]);
    } catch {
      throw new ApiError(0, NETWORK_ERROR, 'Réseau indisponible.');
    } finally {
      clearTimeout(timer);
    }

    if (res.status === 204) return null;
    const data = await res.json().catch(() => null);
    if (res.ok) return data;

    // Réponse d'erreur : on ne garde que le code (le message serveur n'est jamais affiché).
    const code = data && typeof data.code === 'string' ? data.code : `HTTP_${res.status}`;
    throw new ApiError(res.status, code, 'Erreur');
  }

  // ---------------------------------------------------------------- session (M1)
  const session = {
    // Connexion : le serveur pose le cookie et renvoie l'identité.
    async login(email, password) {
      return parseIdentity(await request(ROUTES.session, { method: 'POST', body: { email, password } }));
    },
    // Identité courante, revalidée par le serveur.
    async current() {
      return parseIdentity(await request(ROUTES.session));
    },
    // Déconnexion : le serveur efface le cookie. Une erreur réseau n'empêche pas de quitter l'espace.
    async logout() {
      await request(ROUTES.session, { method: 'DELETE' }).catch(() => {});
    },
  };

  // ---------------------------------------------------------------- données métier (F2 à F5)
  // Mode « demo » : chaque appel redemande l'identité au SERVEUR (c'est lui qui dit qui est
  // connecté, et un 401 / 403 est détecté comme avec les vraies routes), puis le faux backend
  // range les données sous cet identifiant.
  const asCurrentUser = async (fn) => fn((await session.current()).userId);

  const demo = {
    preferences: {
      get: () => asCurrentUser((uid) => demoBackend.getPreferences(uid)),
      update: (changes) => asCurrentUser((uid) => demoBackend.updatePreferences(uid, changes)),
    },
    goals: {
      list: () => asCurrentUser((uid) => demoBackend.listGoals(uid)),
      create: (goal) => asCurrentUser((uid) => demoBackend.createGoal(uid, goal)),
      update: (goalId, changes) => asCurrentUser((uid) => demoBackend.updateGoal(uid, goalId, changes)),
      updateProgress: (goalId, currentValue) => asCurrentUser((uid) => demoBackend.updateGoalProgress(uid, goalId, currentValue)),
      suspend: (goalId) => asCurrentUser((uid) => demoBackend.changeGoalStatus(uid, goalId, 'SUSPENDED')),
      close: (goalId) => asCurrentUser((uid) => demoBackend.changeGoalStatus(uid, goalId, 'CLOSED')),
    },
    challenges: {
      list: () => asCurrentUser((uid) => demoBackend.listChallenges(uid)),
      join: (challengeId) => asCurrentUser((uid) => demoBackend.joinChallenge(uid, challengeId)),
      leave: (challengeId) => asCurrentUser((uid) => demoBackend.leaveChallenge(uid, challengeId)),
    },
    progress: {
      summary: () => asCurrentUser((uid) => demoBackend.progressSummary(uid)),
    },
  };

  // Mode « api » : vraies routes serveur (contrat dans routes.js).
  const http = {
    preferences: {
      get: () => request(ROUTES.preferences),
      update: (changes) => request(ROUTES.preferences, { method: 'PATCH', body: changes }),
    },
    goals: {
      list: () => request(ROUTES.goals),
      create: (goal) => request(ROUTES.goals, { method: 'POST', body: goal }),
      update: (goalId, changes) => request(ROUTES.goal(goalId), { method: 'PATCH', body: changes }),
      updateProgress: (goalId, currentValue) => request(ROUTES.goalProgress(goalId), { method: 'PUT', body: { currentValue } }),
      suspend: (goalId) => request(ROUTES.goalStatus(goalId), { method: 'PUT', body: { status: 'SUSPENDED' } }),
      close: (goalId) => request(ROUTES.goalStatus(goalId), { method: 'PUT', body: { status: 'CLOSED' } }),
    },
    challenges: {
      list: () => request(ROUTES.challenges),
      join: (challengeId) => request(ROUTES.challengeParticipation(challengeId), { method: 'POST' }),
      leave: (challengeId) => request(ROUTES.challengeParticipation(challengeId), { method: 'DELETE' }),
    },
    progress: {
      summary: () => request(ROUTES.progress),
    },
  };

  // Branchement route par route : `liveFeatures` liste les fonctions déjà servies par M2
  // (ex. ['preferences']) ; elles passent par le serveur même si dataSource vaut « demo ».
  const FEATURES = ['preferences', 'goals', 'challenges', 'progress'];
  const isLive = (f) => dataSource === 'api' || liveFeatures.includes(f);
  const features = Object.fromEntries(FEATURES.map((f) => [f, isLive(f) ? http[f] : demo[f]]));
  const usingDemoData = !FEATURES.every(isLive);
  return { session, usingDemoData, baseUrl: root, ...features };
}
