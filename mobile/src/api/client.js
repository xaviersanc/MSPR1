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

export function createApi({ baseUrl = '', fetchImpl = (...args) => fetch(...args), timeoutMs = 10000 } = {}) {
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
  // Routes de M2 (contrat dans routes.js). Aucun identifiant d'utilisateur n'est envoyé : le
  // serveur le tire du cookie de session.
  const preferences = {
    get: () => request(ROUTES.preferences),
    update: (changes) => request(ROUTES.preferences, { method: 'PATCH', body: changes }),
  };
  const goals = {
    list: () => request(ROUTES.goals),
    create: (goal) => request(ROUTES.goals, { method: 'POST', body: goal }),
    update: (goalId, changes) => request(ROUTES.goal(goalId), { method: 'PATCH', body: changes }),
    updateProgress: (goalId, currentValue) => request(ROUTES.goalProgress(goalId), { method: 'PATCH', body: { currentValue } }),
    suspend: (goalId) => request(ROUTES.goalStatus(goalId), { method: 'PATCH', body: { status: 'SUSPENDED' } }),
    close: (goalId) => request(ROUTES.goalStatus(goalId), { method: 'PATCH', body: { status: 'CLOSED' } }),
  };
  const challenges = {
    list: () => request(ROUTES.challenges),
    join: (challengeId) => request(ROUTES.challengeJoin(challengeId), { method: 'POST' }),
    leave: (challengeId) => request(ROUTES.challengeLeave(challengeId), { method: 'POST' }),
  };
  const progress = {
    summary: () => request(ROUTES.progress),
  };

  return { session, preferences, goals, challenges, progress, baseUrl: root };
}
