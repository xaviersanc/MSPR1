import 'server-only';
import { createClient } from '@supabase/supabase-js';

// Client Supabase SERVEUR uniquement (clé secrète (sb_secret_..., ex-service_role)). `server-only` fait échouer le
// build si ce module est importé depuis un composant client : la clé ne part jamais
// vers le navigateur. Ne jamais l'exposer via une variable NEXT_PUBLIC_*.
let client;

export function getDb() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Configuration Supabase manquante (SUPABASE_URL, SUPABASE_SECRET_KEY).');
  }
  client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
