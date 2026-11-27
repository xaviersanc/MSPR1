// Seed Supabase depuis db/seed-data.json (extrait de HAC-DATA-001, données 100 % synthétiques).
// Usage : npm run db:seed   (lit .env.local ; schéma db/schema.sql déjà appliqué)
// Rejouable : upsert par identifiant. Les mots de passe de démo sont hachés (bcrypt) ici,
// jamais stockés en clair. Les statuts de défis sont repris tels quels (non calculés).
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('SUPABASE_URL et SUPABASE_SECRET_KEY sont requis (voir .env.example).');
  process.exit(1);
}
const db = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const data = JSON.parse(readFileSync(new URL('../db/seed-data.json', import.meta.url), 'utf8'));

// Le classeur peut contenir des décimales à virgule ("7,5") et VRAI/FAUX selon l'export.
const num = (v) => (typeof v === 'string' ? Number(v.replace(',', '.')) : v);
const bool = (v) => (typeof v === 'string' ? ['VRAI', 'TRUE', 'OUI'].includes(v.toUpperCase()) : Boolean(v));

// [table, clé primaire (cible de l'upsert), lignes]. L'ordre respecte les clés étrangères ;
// les référentiels (category, unit, role, account_status) sont chargés par db/schema.sql.
const tables = [
  ['users', 'user_id', data.users.map((u) => ({
    user_id: u.userId, email: u.email, display_name: u.displayName, role: u.role,
    account_status: u.accountStatus, password_hash: bcrypt.hashSync(u.demoPassword, 10),
  }))],
  ['preferences', 'preference_id', data.preferences.map((p) => ({
    preference_id: p.preferenceId, user_id: p.userId, theme_prioritaire: p.themePrioritaire,
    notifications: bool(p.notifications), frequence_rappel: p.frequenceRappel,
    moment_prefere: p.momentPrefere, participation_defis: bool(p.participationDefis),
  }))],
  ['goals', 'goal_id', data.goals.map((g) => ({
    goal_id: g.goalId, user_id: g.userId, category: g.category, label: g.label,
    target_value: num(g.targetValue), current_value: num(g.currentValue), unit: g.unit,
    status: g.status, start_date: g.startDate, end_date: g.endDate,
  }))],
  ['challenges', 'challenge_id', data.challenges.map((c) => ({
    challenge_id: c.challengeId, title: c.title, category: c.category, description: c.description,
    start_date: c.startDate, end_date: c.endDate, target_value: num(c.targetValue),
    unit: c.unit, status: c.status, created_by: c.createdBy,
  }))],
  ['participations', 'participation_id', data.participations.map((p) => ({
    participation_id: p.participationId, challenge_id: p.challengeId, user_id: p.userId,
    joined_at: p.joinedAt, progress_value: num(p.progressValue), status: p.status,
  }))],
  ['progress_metrics', 'metric_id', data.metrics.map((m) => ({
    metric_id: m.metricId, user_id: m.userId, period_start: m.periodStart, period_end: m.periodEnd,
    metric_type: m.metricType, label: m.label, value: num(m.value), unit: m.unit,
  }))],
  ['contents', 'content_id', data.contents.map((c) => ({
    content_id: c.contentId, title: c.title, type: c.type, category: c.category, status: c.status,
    published_at: c.publishedAt, updated_at: c.updatedAt, author_id: c.authorId,
  }))],
];

for (const [table, key, rows] of tables) {
  const { error } = await db.from(table).upsert(rows, { onConflict: key });
  if (error) {
    console.error(`Échec sur ${table} : ${error.message}`);
    process.exit(1);
  }
  console.log(`${table}: ${rows.length} lignes`);
}
console.log('Seed terminé.');
