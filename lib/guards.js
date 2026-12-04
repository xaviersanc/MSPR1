// Contrôle d'accès côté serveur. L'identité vient TOUJOURS du jeton validé par le service
// d'auth, jamais d'un identifiant fourni par le client (corps, query, URL).
import { authErrors } from '../auth/errors.js';
import { getAuthClient } from '../auth/authClient.js';
import { HttpError } from './errors.js';
import { errorResponse } from './http.js';
import { readSessionCookie } from './session-cookie.js';

// Jeton : en-tête « Authorization: Bearer » s'il est présent (outils, recette), sinon cookie
// de session httpOnly (navigateur et application). Un en-tête présent mais mal formé est
// refusé : on ne se rabat pas sur le cookie dans ce cas.
export function readToken(request) {
  const header = request.headers.get('authorization');
  if (header) {
    const match = /^Bearer\s+(\S+)$/i.exec(header);
    return match ? match[1] : null;
  }
  return readSessionCookie(request);
}

export async function requireAuth(request, authClient) {
  const token = readToken(request);
  if (!token) throw authErrors.invalidToken();
  return authClient.me(token);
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
