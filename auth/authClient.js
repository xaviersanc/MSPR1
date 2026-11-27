// Client du service d'authentification : SEUL point d'appel du service dans PULSE.
// L'URL vient de AUTH_SERVICE_URL : remplacer le service par le vrai ne change que cette
// valeur. Toute réponse est contrôlée avant usage ; une réponse invalide, inattendue, un
// timeout ou une erreur réseau sont traités comme une indisponibilité (HAC-TECH-001 §4.5).
import { AUTH_CODES, authErrors } from './errors.js';
import { log } from '../lib/logger.js';

const ROLES = ['USER', 'FUNCTIONAL_ADMIN'];
const STATUSES = ['ACTIVE', 'DISABLED'];
const str = (v) => typeof v === 'string' && v.length > 0;

function parseIdentity(b) {
  if (!b || typeof b !== 'object') return null;
  if (![b.userId, b.email, b.displayName].every(str)) return null;
  if (!ROLES.includes(b.role) || !STATUSES.includes(b.accountStatus)) return null;
  return { userId: b.userId, email: b.email, displayName: b.displayName, role: b.role, accountStatus: b.accountStatus };
}

// Erreurs attendues par statut ; PULSE réécrit ses propres messages (le texte du service
// n'est jamais relayé tel quel).
const EXPECTED = {
  login: { 400: authErrors.badRequest, 401: authErrors.invalidCredentials, 403: authErrors.accountDisabled, 503: authErrors.unavailable },
  me: { 401: authErrors.invalidToken, 403: authErrors.accountDisabled, 503: authErrors.unavailable },
};
const CODE_FOR = {
  400: AUTH_CODES.BAD_REQUEST,
  401: { login: AUTH_CODES.INVALID_CREDENTIALS, me: AUTH_CODES.INVALID_TOKEN },
  403: AUTH_CODES.ACCOUNT_DISABLED,
  503: AUTH_CODES.SERVICE_UNAVAILABLE,
};

export function createAuthClient({ baseUrl = process.env.AUTH_SERVICE_URL, fetchImpl = fetch, timeoutMs = 5000 } = {}) {
  async function call(op, path, init) {
    let res;
    let body;
    try {
      if (!baseUrl) throw new Error('AUTH_SERVICE_URL manquante');
      // Course contre un minuteur : le timeout s'applique même si fetch ignore le signal.
      let timer;
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
      });
      try {
        const work = (async () => {
          const r = await fetchImpl(new URL(path, baseUrl), { ...init, cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) });
          return [r, await r.json()];
        })();
        work.catch(() => {});
        [res, body] = await Promise.race([work, timeout]);
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      log('error', 'auth_service_unreachable', { reason: err?.name ?? 'Error' });
      throw authErrors.unavailable();
    }

    if (res.status === 200) return body;

    const make = EXPECTED[op][res.status];
    const expectedCode = typeof CODE_FOR[res.status] === 'object' ? CODE_FOR[res.status][op] : CODE_FOR[res.status];
    if (make && body?.code === expectedCode) throw make();
    log('error', 'auth_service_unexpected_response', { status: res.status });
    throw authErrors.unavailable();
  }

  const unexpected = () => {
    log('error', 'auth_service_invalid_payload');
    return authErrors.unavailable();
  };

  return {
    async login(email, password) {
      const body = await call('login', '/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const identity = parseIdentity(body);
      if (!identity || !str(body.accessToken) || body.tokenType !== 'Bearer' || !Number.isFinite(body.expiresIn)) throw unexpected();
      return { ...identity, accessToken: body.accessToken, tokenType: 'Bearer', expiresIn: body.expiresIn };
    },

    async me(token) {
      const body = await call('me', '/api/v1/auth/me', { headers: { Authorization: `Bearer ${token}` } });
      const identity = parseIdentity(body);
      if (!identity) throw unexpected();
      return identity;
    },
  };
}

let shared;
export const getAuthClient = () => (shared ??= createAuthClient());
