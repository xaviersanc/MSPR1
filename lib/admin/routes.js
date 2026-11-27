// Routes API de l'administration des défis (F6), branchées sur l'authentification de M1.
//
// L'identité vient du jeton Bearer validé par le service d'auth (withAuth → authClient.me),
// jamais du corps ni de l'URL. withAuth refuse avant tout accès à la base : 401 sans jeton
// ou jeton invalide, 403 pour un USER (REC-12), 503 si le service d'auth est indisponible.
// Le service métier refait le contrôle de rôle (défense en profondeur, ACC-SEC-04).
//
// Fabrique sans dépendance à Next.js ni à Supabase : les routes de app/api/admin l'appellent
// avec le vrai service, les tests avec un stockage en mémoire et un client auth simulé.
import { withAuth } from '../guards.js';
import { json } from '../http.js';

export const ADMIN_ROLES = ['FUNCTIONAL_ADMIN'];

const reply = (result) => json(result.body, result.status);

export function createAdminChallengeRoutes({ getService, getClient } = {}) {
  const guard = (handler) => withAuth(handler, { roles: ADMIN_ROLES, getClient });

  return {
    // GET /api/admin/challenges : liste des défis (US-ADM-01).
    list: guard(async ({ identity }) => reply(await getService().listChallenges(identity))),

    // POST /api/admin/challenges : création (US-ADM-02). Un corps non JSON est traité comme
    // un défi vide : le service renvoie 400 avec le détail des champs.
    create: guard(async ({ identity, request }) => {
      const input = await request.json().catch(() => null);
      return reply(await getService().createChallenge(identity, input));
    }),

    // GET /api/admin/challenges/:id : consultation, avec `editable` (false si CLOSED).
    get: guard(async ({ identity, ctx }) => {
      const { id } = await ctx.params;
      return reply(await getService().getChallenge(identity, id));
    }),

    // PATCH /api/admin/challenges/:id : modification (US-ADM-03). 409 si le défi est CLOSED.
    update: guard(async ({ identity, request, ctx }) => {
      const { id } = await ctx.params;
      const patch = await request.json().catch(() => null);
      return reply(await getService().updateChallenge(identity, id, patch));
    }),
  };
}
