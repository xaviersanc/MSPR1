import { getAuthClient } from '@/auth/authClient';
import { authErrors } from '@/auth/errors';
import { withAuth } from '@/lib/guards';
import { errorResponse, json } from '@/lib/http';

export const dynamic = 'force-dynamic';

// POST /api/session : connexion depuis l'interface PULSE. Passe par le client auth
// (HTTP vers AUTH_SERVICE_URL). Réponse : identité + accessToken (le jeton doit être
// retourné au front pour les appels suivants ; il n'est jamais journalisé).
export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (typeof body?.email !== 'string' || typeof body?.password !== 'string' || !body.email.trim() || !body.password) {
      throw authErrors.badRequest();
    }
    return json(await getAuthClient().login(body.email.trim(), body.password));
  } catch (err) {
    return errorResponse(err);
  }
}

// GET /api/session : identité courante (rôle inclus), validée auprès du service d'auth.
export const GET = withAuth(({ identity }) => json(identity));
