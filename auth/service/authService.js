// Service d'authentification conforme à HAC-API-001. Zone ISOLÉE : le reste de PULSE
// ne l'appelle que par HTTP (voir auth/authClient.js). La persistance est injectée
// (`repo`) pour pouvoir tester sans base.
import bcrypt from 'bcryptjs';
import { authErrors } from '../errors.js';
import { HttpError } from '../../lib/errors.js';
import { log } from '../../lib/logger.js';
import { generateToken, hashToken } from './tokens.js';

const TTL_SECONDS = 3600;
// Hachage factice : on compare toujours un hash, même si l'email est inconnu, pour que
// le temps de réponse ne révèle pas l'existence d'un compte.
let dummyHash;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync('dummy-password-not-used', 10));

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

const identityOf = (u) => ({
  userId: u.id,
  email: u.email,
  displayName: u.display_name,
  role: u.role,
  accountStatus: u.account_status,
});

export function createAuthService(repo, { now = () => new Date() } = {}) {
  // Toute panne (interrupteur 503, base injoignable, bug) devient un 503 maîtrisé.
  async function guarded(fn) {
    try {
      if (await repo.isUnavailable()) throw authErrors.unavailable();
      return await fn();
    } catch (err) {
      if (err instanceof HttpError) throw err;
      log('error', 'auth_backend_failure', { reason: err?.name ?? 'Error' });
      throw authErrors.unavailable();
    }
  }

  return {
    async login(body) {
      const email = body?.email;
      const password = body?.password;
      if (!isNonEmptyString(email) || typeof password !== 'string' || password.length === 0) {
        throw authErrors.badRequest();
      }
      return guarded(async () => {
        const user = await repo.findUserByEmail(email.trim().toLowerCase());
        const ok = await bcrypt.compare(password, user?.password_hash ?? getDummyHash());
        if (!user || !ok) throw authErrors.invalidCredentials();
        // 403 uniquement une fois email ET mot de passe validés.
        if (user.account_status === 'DISABLED') throw authErrors.accountDisabled();

        const token = generateToken();
        const expiresAt = new Date(now().getTime() + TTL_SECONDS * 1000);
        await repo.createSession({ userId: user.id, tokenHash: hashToken(token), expiresAt: expiresAt.toISOString() });
        return { ...identityOf(user), accessToken: token, tokenType: 'Bearer', expiresIn: TTL_SECONDS };
      });
    },

    async me(token) {
      if (!isNonEmptyString(token)) throw authErrors.invalidToken();
      return guarded(async () => {
        const session = await repo.findSession(hashToken(token));
        if (!session || new Date(session.expires_at) <= now()) throw authErrors.invalidToken();
        const user = await repo.findUserById(session.user_id);
        if (!user) throw authErrors.invalidToken();
        if (user.account_status === 'DISABLED') throw authErrors.accountDisabled();
        return identityOf(user);
      });
    },
  };
}
