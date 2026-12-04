// Remet les DONNÉES de la base dans l'état du seed (HAC-DATA-001), sans toucher au schéma.
// Usage : npm run db:reset-data -- --yes
// À lancer juste avant la campagne de recette (REC-06, 07, 08, 13 écrivent en base) en
// prévenant l'équipe (la base de recette est la base commune). Destructif : supprime les lignes absentes du seed (créées pendant les
// essais), toutes les sessions, puis rejoue le seed (restaure les lignes modifiées) et remet
// l'interrupteur 503 sur « disponible ». Le schéma (db/schema.sql) n'est pas modifié.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('SUPABASE_URL et SUPABASE_SECRET_KEY sont requis (.env.local de recette).');
  process.exit(1);
}
const host = new URL(url).host;
if (!process.argv.includes('--yes')) {
  console.error(`Base visée : ${host}\nCommande destructive. Relancer avec --yes après avoir prévenu l'équipe :\n  npm run db:reset-data -- --yes`);
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });
const seed = JSON.parse(readFileSync(new URL('../db/seed-data.json', import.meta.url), 'utf8'));

// Du plus dépendant au moins dépendant (clés étrangères). Sessions : toutes supprimées.
const plan = [
  ['participations', 'participation_id', seed.participations.map((r) => r.participationId)],
  ['goals', 'goal_id', seed.goals.map((r) => r.goalId)],
  ['progress_metrics', 'metric_id', seed.metrics.map((r) => r.metricId)],
  ['preferences', 'preference_id', seed.preferences.map((r) => r.preferenceId)],
  ['contents', 'content_id', seed.contents.map((r) => r.contentId)],
  ['challenges', 'challenge_id', seed.challenges.map((r) => r.challengeId)],
  ['users', 'user_id', seed.users.map((r) => r.userId)],
];

async function run(label, query) {
  const { error, count } = await query;
  if (error) { console.error(`Échec (${label}) : ${error.message}`); process.exit(1); }
  console.log(`${label} : ${count ?? 0} ligne(s) supprimée(s)`);
}

console.log(`Base : ${host}`);
await run('sessions', db.from('sessions').delete({ count: 'exact' }).not('session_id', 'is', null));
for (const [table, pk, ids] of plan) {
  await run(table, db.from(table).delete({ count: 'exact' }).not(pk, 'in', `(${ids.join(',')})`));
}

const result = spawnSync(process.execPath, [fileURLToPath(new URL('./seed.mjs', import.meta.url))], { stdio: 'inherit', env: process.env });
if (result.status !== 0) process.exit(result.status ?? 1);

const { error } = await db.from('app_settings').upsert(
  { key: 'auth_service_unavailable', value: 'false', updated_at: new Date().toISOString() }, { onConflict: 'key' });
if (error) { console.error('Échec (interrupteur 503) : ' + error.message); process.exit(1); }
console.log('Interrupteur 503 : désactivé.\nBase de recette remise à l\'état du seed. Contrôle : db/verify.sql ou GET /api/health.');
