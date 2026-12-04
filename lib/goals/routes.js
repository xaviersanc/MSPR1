// Routes API des objectifs (F3), branchées sur l'authentification de M1.
//
// withAuth valide le jeton (cookie httpOnly ou Bearer) AVANT tout accès à la base :
// 401 sans jeton ou jeton invalide, 503 si le service d'auth est indisponible.
// Pas de restriction de rôle : chacun gère SES objectifs. L'id de l'URL désigne un objectif,
// jamais un utilisateur : celui d'un autre donne 404 (le service filtre par identité).
//
// Fabrique sans dépendance à Next.js ni à Supabase (tests : stockage en mémoire).
import { withAuth } from '../guards.js';
import { json } from '../http.js';

const body = (request) => request.json().catch(() => null); // non JSON → 400 VALIDATION_ERROR
const goalId = async (ctx) => (await ctx.params).id;

export function createGoalRoutes({ getService, getClient } = {}) {
  const guard = (handler) => withAuth(handler, { getClient });

  return {
    // GET /api/goals : ses objectifs, tous états confondus (US-GOAL-01 à 04).
    list: guard(async ({ identity }) => json(await getService().list(identity))),

    // POST /api/goals : création (US-GOAL-01), 201.
    create: guard(async ({ identity, request }) => json(await getService().create(identity, await body(request)), 201)),

    // GET /api/goals/:id : consultation.
    get: guard(async ({ identity, ctx }) => json(await getService().get(identity, await goalId(ctx)))),

    // PATCH /api/goals/:id : modification d'un objectif ACTIVE (US-GOAL-02).
    update: guard(async ({ identity, request, ctx }) =>
      json(await getService().update(identity, await goalId(ctx), await body(request)))),

    // PATCH /api/goals/:id/progress { currentValue } (US-GOAL-04).
    progress: guard(async ({ identity, request, ctx }) =>
      json(await getService().updateProgress(identity, await goalId(ctx), await body(request)))),

    // PATCH /api/goals/:id/status { status: SUSPENDED | CLOSED } (US-GOAL-03).
    status: guard(async ({ identity, request, ctx }) =>
      json(await getService().changeStatus(identity, await goalId(ctx), await body(request)))),
  };
}
