import { HttpError } from './errors.js';
import { log } from './logger.js';

const NO_STORE = { 'Cache-Control': 'no-store' };

export function json(body, status = 200) {
  return Response.json(body, { status, headers: NO_STORE });
}

// Toute erreur sort au format {code, message}. Une erreur inattendue devient un 500
// générique : jamais de stack trace ni de message interne côté client.
export function errorResponse(err) {
  if (err instanceof HttpError) {
    return json({ code: err.code, message: err.message }, err.status);
  }
  log('error', 'unhandled_error', { reason: err?.name ?? 'Error' });
  return json({ code: 'INTERNAL_ERROR', message: 'Une erreur est survenue. Réessayez plus tard.' }, 500);
}
