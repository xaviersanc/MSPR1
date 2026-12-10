// Route API de la synthèse de progression (F5), branchée sur l'authentification de M1.
// Synthèse strictement personnelle : tout vient de l'identité du jeton.
import { withAuth } from '../guards.js';
import { json } from '../http.js';

export function createProgressRoutes({ getService, getClient } = {}) {
  return {
    // GET /api/progress (US-PROG-01, 02).
    summary: withAuth(async ({ identity }) => json(await getService().summary(identity)), { getClient }),
  };
}
