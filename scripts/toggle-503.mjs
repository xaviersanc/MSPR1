// Interrupteur du 503 (REC-04) : simule l'indisponibilité du service d'auth, sans redéployer.
// Usage : npm run auth:503 -- on | off | status
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
const action = process.argv[2];
if (!url || !key || !['on', 'off', 'status'].includes(action)) {
  console.error('Usage : npm run auth:503 -- on|off|status (SUPABASE_URL et SUPABASE_SECRET_KEY requis dans .env.local)');
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

if (action !== 'status') {
  const { error } = await db.from('app_settings').upsert(
    { key: 'auth_service_unavailable', value: action === 'on' ? 'true' : 'false', updated_at: new Date().toISOString() },
    { onConflict: 'key' },
  );
  if (error) { console.error('Échec : ' + error.message); process.exit(1); }
}
const { data, error } = await db.from('app_settings').select('value').eq('key', 'auth_service_unavailable').maybeSingle();
if (error) { console.error('Échec : ' + error.message); process.exit(1); }
console.log(data?.value === 'true' ? 'Service d\'auth INDISPONIBLE (503 actif)' : 'Service d\'auth disponible');
