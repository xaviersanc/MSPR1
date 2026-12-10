// Routes API des préférences (F2), branchées sur l'authentification de M1.
//
// withAuth valide le jeton (cookie httpOnly ou Bearer) AVANT tout accès à la base :
// 401 sans jeton ou jeton invalide, 503 si le service d'auth est indisponible.
// Pas de restriction de rôle : chacun (USER ou FUNCTIONAL_ADMIN) gère SES préférences.
//
// Fabrique sans dépendance à Next.js ni à Supabase : app/api/preferences l'appelle avec le
// vrai service, les tests avec un stockage en mémoire et un client auth simulé.
import { withAuth } from '../guards.js';
import { json } from '../http.js';

export function createPreferencesRoutes({ getService, getClient } = {}) {
  const guard = (handler) => withAuth(handler, { getClient });

  return {
    // GET /api/preferences : lire ses préférences (US-PREF-01).
    get: guard(async ({ identity }) => json(await getService().get(identity))),

    // PATCH /api/preferences : modifier ses préférences (US-PREF-02, REC-06).
    // Un corps non JSON devient null : le service répond 400 VALIDATION_ERROR.
    update: guard(async ({ identity, request }) => {
      const input = await request.json().catch(() => null);
      return json(await getService().update(identity, input));
    }),
  };
}
