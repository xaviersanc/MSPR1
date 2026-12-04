import 'server-only';
import { cookies } from 'next/headers';
import { getAuthClient } from '@/auth/authClient';
import { SESSION_COOKIE } from '@/lib/session-cookie';
import { resolveIdentity } from './identity-core.js';

// Identité pour les PAGES admin (app/admin), rendues côté serveur (ANO-01).
// Le jeton est lu dans le cookie httpOnly posé par POST /api/session, puis validé auprès du
// service d'auth (authClient.me). Renvoie { userId, email, displayName, role, accountStatus }
// ou null : l'espace admin est fermé par défaut (voir identity-core.js).
export async function getCurrentIdentity() {
  const store = await cookies();
  return resolveIdentity(store.get(SESSION_COOKIE)?.value ?? null, getAuthClient());
}
