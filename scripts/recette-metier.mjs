#!/usr/bin/env node
// Recette boîte noire des API métier de M2 (F2 à F5) : REC-06 à 10, REC-S3 à S5, REC-S8.
// Passe par HTTP comme l'interface (connexion d'Alex, puis jeton Bearer), sur un PULSE lancé.
//
// Usage (serveur PULSE démarré, seed HAC-DATA-001 appliqué) :
//   PULSE_URL=http://localhost:3000 node --env-file=.env.local scripts/recette-metier.mjs
//
// Ce script ÉCRIT dans la base (préférence, objectif, participations), puis la REMET dans son
// état de départ : préférence restaurée par l'API, lignes créées supprimées avec la clé serveur
// (SUPABASE_URL, SUPABASE_SECRET_KEY de .env.local). Il vérifie à la fin que les données d'Alex
// sont identiques à celles du début. Sortie : une ligne par vérification, code 1 si une échoue.
import { createClient } from '@supabase/supabase-js';

const base = (process.env.PULSE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('SUPABASE_URL et SUPABASE_SECRET_KEY requis (node --env-file=.env.local ...), pour remettre la base en état.');
  process.exit(2);
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const ALEX = { userId: 'usr-10027', email: 'alex.martin@demo.healthaicoach.fr', password: 'DemoPassword!' };

let failures = 0;
function check(id, label, condition, detail = '') {
  if (condition) console.log(`OK  ${id.padEnd(8)} ${label}`);
  else {
    failures += 1;
    console.log(`KO  ${id.padEnd(8)} ${label}${detail ? ` → ${detail}` : ''}`);
  }
}

let token;
async function call(method, path, body) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, json: await res.json().catch(() => null) };
}
const show = (r) => `${r.status} ${JSON.stringify(r.json)?.slice(0, 160)}`;

// État des données d'Alex, pour vérifier la remise en état.
async function snapshot() {
  const read = async (table, order) => {
    const { data, error } = await db.from(table).select('*').eq('user_id', ALEX.userId).order(order);
    if (error) throw error;
    return data;
  };
  return JSON.stringify({
    preferences: await read('preferences', 'preference_id'),
    goals: await read('goals', 'goal_id'),
    participations: await read('participations', 'participation_id'),
  });
}

const created = { goals: [], participations: [] };

async function cleanUp(originalPrefs) {
  if (originalPrefs) {
    const { preferenceId: _id, ...values } = originalPrefs;
    await call('PATCH', '/api/preferences', values);
  }
  if (created.goals.length) {
    const { error } = await db.from('goals').delete().eq('user_id', ALEX.userId).in('goal_id', created.goals);
    if (error) throw error;
  }
  if (created.participations.length) {
    const { error } = await db.from('participations').delete().eq('user_id', ALEX.userId).in('participation_id', created.participations);
    if (error) throw error;
  }
}

async function main() {
  const before = await snapshot();

  const login = await call('POST', '/api/v1/auth/login', { email: ALEX.email, password: ALEX.password });
  if (login.status !== 200) {
    console.error(`Connexion d'Alex impossible (${show(login)}). Le serveur et AUTH_SERVICE_URL sont-ils bons ?`);
    process.exit(2);
  }
  token = login.json.accessToken;

  const prefs = await call('GET', '/api/preferences');
  const originalPrefs = prefs.status === 200 ? prefs.json : null;

  try {
    // ---------------------------------------------------------------- REC-06 préférences
    check('REC-06', 'préférences initiales de pref-001', originalPrefs?.preferenceId === 'pref-001' && originalPrefs.momentPrefere === 'MATIN', show(prefs));
    const saved = await call('PATCH', '/api/preferences', { momentPrefere: 'SOIR' });
    check('REC-06', 'moment préféré passé à SOIR', saved.status === 200 && saved.json.momentPrefere === 'SOIR', show(saved));
    const reread = await call('GET', '/api/preferences');
    check('REC-06', 'SOIR conservé après relecture', reread.json?.momentPrefere === 'SOIR', show(reread));
    const badPref = await call('PATCH', '/api/preferences', { momentPrefere: 'NUIT' });
    check('REC-S7', 'valeur hors liste refusée (400)', badPref.status === 400, show(badPref));

    // ---------------------------------------------------------------- REC-07 objectifs
    const goal = await call('POST', '/api/goals', { label: 'Marcher 30 minutes', category: 'ACTIVITE', targetValue: 30, unit: 'min/jour' });
    if (goal.json?.goalId) created.goals.push(goal.json.goalId);
    check('REC-07', 'objectif créé (201, ACTIVE, 0/30)', goal.status === 201 && goal.json.status === 'ACTIVE' && goal.json.currentValue === 0, show(goal));
    const id = goal.json?.goalId;

    const list = await call('GET', '/api/goals');
    const ids = list.json?.map?.((g) => g.goalId) ?? [];
    check('REC-07', 'liste : goal-001, goal-002, goal-009 puis le nouveau', JSON.stringify(ids) === JSON.stringify(['goal-001', 'goal-002', 'goal-009', id]), ids.join(','));

    const prog = await call('PATCH', `/api/goals/${id}/progress`, { currentValue: 10 });
    check('REC-07', 'progression 10/30', prog.status === 200 && prog.json.currentValue === 10, show(prog));
    const edit = await call('PATCH', `/api/goals/${id}`, { targetValue: 45 });
    check('REC-07', 'modification d\'un objectif ACTIVE', edit.status === 200 && edit.json.targetValue === 45, show(edit));
    const susp = await call('PATCH', `/api/goals/${id}/status`, { status: 'SUSPENDED' });
    check('REC-07', 'suspension → SUSPENDED', susp.status === 200 && susp.json.status === 'SUSPENDED', show(susp));
    const get = await call('GET', `/api/goals/${id}`);
    check('REC-07', 'objectif suspendu toujours consultable', get.status === 200 && get.json.status === 'SUSPENDED', show(get));
    const editSusp = await call('PATCH', `/api/goals/${id}`, { targetValue: 50 });
    check('RG-GOAL', 'SUSPENDED non modifiable (409)', editSusp.status === 409, show(editSusp));
    const close = await call('PATCH', `/api/goals/${id}/status`, { status: 'CLOSED' });
    check('RG-GOAL', 'SUSPENDED → CLOSED', close.status === 200 && close.json.status === 'CLOSED' && close.json.endDate, show(close));
    const reopen = await call('PATCH', `/api/goals/${id}/status`, { status: 'SUSPENDED' });
    check('RG-GOAL', 'CLOSED : plus de changement d\'état (409)', reopen.status === 409, show(reopen));

    // ---------------------------------------------------------------- REC-S8 refus
    for (const targetValue of [0, -5, '']) {
      const r = await call('POST', '/api/goals', { label: 'Test', category: 'ACTIVITE', targetValue, unit: 'min/jour' });
      if (r.json?.goalId) created.goals.push(r.json.goalId);
      check('REC-S8', `cible ${JSON.stringify(targetValue)} refusée (400)`, r.status === 400, show(r));
    }
    const neg = await call('PATCH', '/api/goals/goal-001/progress', { currentValue: -1 });
    check('REC-S8', 'progression négative refusée (400)', neg.status === 400, show(neg));
    const closedEdit = await call('PATCH', '/api/goals/goal-009', { label: 'Autre' });
    check('REC-S8', 'goal-009 (CLOSED) non modifiable (409)', closedEdit.status === 409, show(closedEdit));
    const other = await call('PATCH', '/api/goals/goal-003', { label: 'Piraté' });
    check('ACC-GOAL', 'objectif de Samira (goal-003) : 404', other.status === 404, show(other));
    const afterRefusals = await call('GET', '/api/goals');
    check('REC-S8', 'rien d\'enregistré par les refus', afterRefusals.json?.length === 4, `${afterRefusals.json?.length} objectifs`);

    // ---------------------------------------------------------------- REC-08 et 09 défis
    const challenges = await call('GET', '/api/challenges');
    check('REC-08', '6 défis listés', challenges.json?.length === 6, show(challenges));
    const leak = JSON.stringify(challenges.json ?? '');
    check('RG-PROG', 'aucun autre participant dans la liste', !/usr-100(28|30|31)|userId/.test(leak));

    // Inscriptions simultanées (double clic) : l'index unique de la base doit trancher.
    const burst = await Promise.all(Array.from({ length: 5 }, () => call('POST', '/api/challenges/chl-005/join')));
    for (const r of burst) if (r.json?.participationId) created.participations.push(r.json.participationId);
    const statuses = burst.map((r) => r.status).sort();
    check('REC-08', 'chl-005 : une seule inscription sur 5 envois simultanés', JSON.stringify(statuses) === JSON.stringify([201, 409, 409, 409, 409]), statuses.join(','));
    check('REC-08', 'les refus disent ALREADY_JOINED', burst.filter((r) => r.status === 409).every((r) => r.json?.code === 'ALREADY_JOINED'), burst.map(show).join(' | '));
    const { data: active } = await db.from('participations').select('participation_id')
      .eq('user_id', ALEX.userId).eq('challenge_id', 'chl-005').eq('status', 'ACTIVE');
    check('REC-08', 'une seule participation ACTIVE en base', active?.length === 1, `${active?.length}`);
    const again = await call('POST', '/api/challenges/chl-005/join');
    check('REC-08', 'nouvel essai : ALREADY_JOINED, pas de doublon', again.status === 409 && again.json?.code === 'ALREADY_JOINED', show(again));

    const closedJoin = await call('POST', '/api/challenges/chl-004/join');
    check('REC-09', 'chl-004 (CLOSED) : inscription refusée', closedJoin.status === 409 && closedJoin.json?.code === 'CHALLENGE_CLOSED', show(closedJoin));
    const chl004 = await call('GET', '/api/challenges/chl-004');
    check('REC-09', 'chl-004 consultable, part-007 toujours COMPLETED', chl004.status === 200 && chl004.json.myParticipation?.participationId === 'part-007' && chl004.json.myParticipation.status === 'COMPLETED', show(chl004));
    const dup = await call('POST', '/api/challenges/chl-001/join');
    check('REC-S3', 'chl-001 : déjà inscrit (ALREADY_JOINED)', dup.status === 409 && dup.json?.code === 'ALREADY_JOINED', show(dup));
    const upcoming = await call('POST', '/api/challenges/chl-003/join');
    check('REC-S4', 'chl-003 (UPCOMING) : inscription refusée', upcoming.status === 409 && upcoming.json?.code === 'CHALLENGE_UPCOMING', show(upcoming));

    // ---------------------------------------------------------------- REC-S5 retour après LEFT
    const rejoin = await call('POST', '/api/challenges/chl-002/join');
    if (rejoin.json?.participationId) created.participations.push(rejoin.json.participationId);
    check('REC-S5', 'chl-002 après LEFT : nouvelle participation ACTIVE', rejoin.status === 201 && rejoin.json.participationId !== 'part-006', show(rejoin));
    const { data: rows002 } = await db.from('participations').select('participation_id, status')
      .eq('user_id', ALEX.userId).eq('challenge_id', 'chl-002').order('created_at');
    check('REC-S5', 'part-006 (LEFT) conservée', rows002?.some((r) => r.participation_id === 'part-006' && r.status === 'LEFT'), JSON.stringify(rows002));
    const leave = await call('POST', '/api/challenges/chl-002/leave');
    check('REC-S5', 'quitter → LEFT', leave.status === 200 && leave.json.status === 'LEFT', show(leave));
    const leaveAgain = await call('POST', '/api/challenges/chl-002/leave');
    check('REC-S5', 'quitter une seconde fois : NOT_PARTICIPATING', leaveAgain.status === 409 && leaveAgain.json?.code === 'NOT_PARTICIPATING', show(leaveAgain));

    // ---------------------------------------------------------------- REC-10 synthèse
    const summary = await call('GET', '/api/progress');
    const s = summary.json ?? {};
    check('REC-10', 'synthèse lue (200)', summary.status === 200, show(summary));
    check('REC-10', 'métriques met-001 (5 j) et met-002 (4 j)', JSON.stringify(s.metrics?.map((m) => [m.metricId, m.value])) === '[["met-001",5],["met-002",4]]', JSON.stringify(s.metrics));
    check('REC-10', 'état vide pour WELLBEING_CHECKINS et HYDRATION_DAYS', ['WELLBEING_CHECKINS', 'HYDRATION_DAYS'].every((t) => s.missingMetrics?.includes(t)), JSON.stringify(s.missingMetrics));
    check('REC-10', 'objectifs goal-001 (6250/8000), goal-002, goal-009 (CLOSED)', s.goals?.some((g) => g.goalId === 'goal-001' && g.currentValue === 6250 && g.targetValue === 8000) && s.goals?.some((g) => g.goalId === 'goal-009' && g.status === 'CLOSED'));
    const parts = new Map(s.participations?.map((p) => [p.participationId, p]) ?? []);
    check('REC-10', 'participations chl-001 (7800), chl-002 (LEFT), chl-004 (COMPLETED)', parts.get('part-001')?.progressValue === 7800 && parts.get('part-006')?.status === 'LEFT' && parts.get('part-007')?.status === 'COMPLETED');
    check('RG-PROG', 'aucun autre salarié, aucun classement', !/usr-100(28|30|31)|Samira|Chloé|Mehdi|userId|rank/i.test(JSON.stringify(s)));

    // ---------------------------------------------------------------- accès
    const saved_token = token;
    token = undefined;
    const anon = await call('GET', '/api/goals');
    check('ACC-SEC', 'sans jeton : 401', anon.status === 401 && anon.json?.code === 'AUTH_INVALID_TOKEN', show(anon));
    token = saved_token;
  } finally {
    await cleanUp(originalPrefs);
    const after = await snapshot();
    check('ÉTAT', 'données d\'Alex remises comme au départ', after === before);
  }

  console.log(failures ? `\n${failures} vérification(s) en échec.` : '\nToutes les vérifications sont conformes.');
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error('Erreur inattendue :', err?.message ?? err);
  process.exit(2);
});
