// Session par cookie httpOnly (décision d'équipe, audit du 27/11).
//
// - POST /api/session pose le cookie : le jeton n'est plus lisible par le JavaScript du
//   navigateur (ni sessionStorage, ni localStorage) et ne transite plus dans le corps de réponse.
// - Les gardes (lib/guards.js) lisent le jeton dans l'en-tête Authorization (outils, recette,
//   API) ou, à défaut, dans ce cookie (navigateur, application Expo web et mobile).
// - DELETE /api/session efface le cookie (déconnexion).
//
// Le cookie est SameSite=Lax (pas d'envoi sur une requête intersite de type POST) et Secure
// en production (HTTPS). En local (http://localhost), Secure est retiré sinon le navigateur
// et les applications mobiles le refusent.
export const SESSION_COOKIE = 'pulse_session';

const secure = () => process.env.NODE_ENV === 'production';

export function sessionCookie(token, maxAgeSeconds) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
  ];
  if (secure()) parts.push('Secure');
  return parts.join('; ');
}

export function clearedSessionCookie() {
  return sessionCookie('', 0);
}

// Lit le jeton dans l'en-tête Cookie d'une requête (Request standard). null si absent.
export function readSessionCookie(request) {
  const header = request.headers.get('cookie') ?? '';
  for (const pair of header.split(';')) {
    const index = pair.indexOf('=');
    if (index === -1) continue;
    if (pair.slice(0, index).trim() !== SESSION_COOKIE) continue;
    try {
      const value = decodeURIComponent(pair.slice(index + 1).trim());
      return value || null;
    } catch {
      return null;
    }
  }
  return null;
}
