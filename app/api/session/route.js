import { getAuthClient } from '@/auth/authClient';
import { authErrors } from '@/auth/errors';
import { withAuth } from '@/lib/guards';
import { errorResponse, json } from '@/lib/http';
import { createLoginLimiter, loginKey } from '@/lib/rate-limit';
import { clearedSessionCookie, sessionCookie } from '@/lib/session-cookie';

export const dynamic = 'force-dynamic';

// Freine la force brute sur la connexion (429 après 10 échecs en 15 min, par IP + email).
// Appliqué ici, côté PULSE : le contrat HAC-API-001 du service d'auth reste inchangé.
const limiter = createLoginLimiter();

// POST /api/session : connexion depuis l'interface PULSE (web et application Expo). Passe par
// le client auth (HTTP vers AUTH_SERVICE_URL). Le jeton est posé dans un cookie httpOnly
// (lib/session-cookie.js) et n'est PAS renvoyé dans le corps : le front ne le voit jamais.
// Réponse : identité seule { userId, email, displayName, role, accountStatus }.
export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (typeof body?.email !== 'string' || typeof body?.password !== 'string' || !body.email.trim() || !body.password) {
      throw authErrors.badRequest();
    }
    const key = loginKey(request, body.email);
    limiter.check(key);
    let session;
    try {
      session = await getAuthClient().login(body.email.trim(), body.password);
    } catch (err) {
      // Seuls les refus d'identifiants comptent : une panne du service n'est pas une tentative.
      if (err?.status === 401 || err?.status === 403) limiter.fail(key);
      throw err;
    }
    limiter.success(key);
    const { accessToken, tokenType, expiresIn, ...identity } = session;
    const res = json(identity);
    res.headers.append('Set-Cookie', sessionCookie(accessToken, expiresIn));
    return res;
  } catch (err) {
    return errorResponse(err);
  }
}

// GET /api/session : identité courante (rôle inclus), validée auprès du service d'auth.
export const GET = withAuth(({ identity }) => json(identity));

// DELETE /api/session : déconnexion. HAC-API-001 ne prévoit pas de révocation : PULSE efface
// le cookie (le jeton expire de lui-même côté service). Toujours 204, même sans session.
export function DELETE() {
  const res = new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  res.headers.append('Set-Cookie', clearedSessionCookie());
  return res;
}
