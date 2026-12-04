// Limitation des tentatives de connexion (force brute), en mémoire.
//
// Limite connue : le compteur vit dans l'instance serverless (Vercel). Il freine un
// essai répété sur une même instance, mais n'est pas partagé entre instances ni conservé
// après un redémarrage. Une vraie limite globale demanderait un stockage partagé (V2).
import { HttpError } from './errors.js';

export const RATE_LIMITED = 'RATE_LIMITED';

export function createLoginLimiter({ max = 10, windowMs = 15 * 60 * 1000, now = () => Date.now(), maxKeys = 5000 } = {}) {
  const hits = new Map(); // clé → { count, resetAt }

  const live = (key) => {
    const entry = hits.get(key);
    if (entry && entry.resetAt <= now()) { hits.delete(key); return null; }
    return entry ?? null;
  };

  return {
    // Lève 429 si trop d'échecs récents pour cette clé.
    check(key) {
      const entry = live(key);
      if (entry && entry.count >= max) {
        throw new HttpError(429, RATE_LIMITED, 'Trop de tentatives. Réessayez dans quelques minutes.');
      }
    },
    fail(key) {
      const entry = live(key);
      if (entry) { entry.count += 1; return; }
      if (hits.size >= maxKeys) hits.delete(hits.keys().next().value);
      hits.set(key, { count: 1, resetAt: now() + windowMs });
    },
    success(key) { hits.delete(key); },
  };
}

// Clé = adresse IP + email normalisé. Ni l'un ni l'autre ne sont journalisés.
export function loginKey(request, email) {
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'inconnue';
  return `${ip}|${String(email ?? '').trim().toLowerCase()}`;
}
