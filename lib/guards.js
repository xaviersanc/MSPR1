// Contrôle d'accès côté serveur. L'identité vient TOUJOURS du jeton validé par le service
// d'auth, jamais d'un identifiant fourni par le client (corps, query, URL).
import { authErrors } from '../auth/errors.js';
import { getAuthClient } from '../auth/authClient.js';
import { HttpError } from './errors.js';
import { errorResponse } from './http.js';

export async function requireAuth(request, authClient) {
  const match = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '');
  if (!match) throw authErrors.invalidToken();
  return authClient.me(match[1]);
}

export function requireRole(identity, ...roles) {
  if (!roles.includes(identity.role)) {
    throw new HttpError(403, 'FORBIDDEN', "Vous n'avez pas accès à cette ressource.");
  }
  return identity;
}

// Enveloppe pour les routes protégées :
//   export const GET = withAuth(async ({ identity, request, ctx }) => json(...), { roles: ['FUNCTIONAL_ADMIN'] });
// `getClient` est injectable pour les tests.
export function withAuth(handler, { roles, getClient } = {}) {
  return async (request, ctx) => {
    try {
      const client = (getClient ?? getAuthClient)();
      const identity = await requireAuth(request, client);
      if (roles) requireRole(identity, ...roles);
      return await handler({ request, ctx, identity });
    } catch (err) {
      return errorResponse(err);
    }
  };
}
