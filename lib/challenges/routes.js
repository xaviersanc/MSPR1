// Routes API des défis côté utilisateur (F4), branchées sur l'authentification de M1.
// Tout utilisateur connecté (USER ou FUNCTIONAL_ADMIN) peut consulter et rejoindre un défi ;
// la participation est toujours celle de l'identité du jeton.
//
// Fabrique sans dépendance à Next.js ni à Supabase (tests : stockage en mémoire).
import { withAuth } from '../guards.js';
import { json } from '../http.js';

const challengeId = async (ctx) => (await ctx.params).id;

export function createChallengeRoutes({ getService, getClient } = {}) {
  const guard = (handler) => withAuth(handler, { getClient });

  return {
    // GET /api/challenges : liste avec `myParticipation` (US-CHAL-01).
    list: guard(async ({ identity }) => json(await getService().list(identity))),

    // GET /api/challenges/:id : détail (US-CHAL-02), UPCOMING et CLOSED compris.
    get: guard(async ({ identity, ctx }) => json(await getService().get(identity, await challengeId(ctx)))),

    // POST /api/challenges/:id/join : rejoindre (US-CHAL-03), 201.
    join: guard(async ({ identity, ctx }) => json(await getService().join(identity, await challengeId(ctx)), 201)),

    // POST /api/challenges/:id/leave : quitter → LEFT (US-CHAL-04).
    leave: guard(async ({ identity, ctx }) => json(await getService().leave(identity, await challengeId(ctx)))),
  };
}
