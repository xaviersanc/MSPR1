import 'server-only';
import { cookies } from 'next/headers';
import { getAuthClient } from '@/auth/authClient.js';
import { SESSION_COOKIE } from '@/lib/session-cookie.js';
import { log } from '@/lib/logger.js';
import { resolveIdentity } from './identity-core.js';

// Identité pour les PAGES admin (app/admin), rendues côté serveur.
//
// Une navigation n'envoie pas d'en-tête Authorization : le jeton vient du cookie httpOnly
// posé à la connexion (POST /api/session, lib/session-cookie.js). Dans une page serveur
// Next 15, `cookies()` est asynchrone ; Next a déjà décodé la valeur.
// Fermé par défaut : toute anomalie → null → la page répond « refusé » (jamais ouvert).
export async function getCurrentIdentity() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value ?? null;
  return resolveIdentity(token, getAuthClient(), (err) =>
    log('warn', 'admin_identity_unresolved', { code: err?.code ?? 'UNKNOWN' }));
}
