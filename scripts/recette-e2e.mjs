#!/usr/bin/env node
// Recette de bout en bout dans un navigateur (campagne 5, docs/03-recette.md §8) : parcours
// d'Alex, Thomas et Léa à l'écran, à 1280 et 375 px, contre un PULSE déployé ou local.
//
// Outils de mesure, volontairement hors des dépendances du projet (comme a11y-front.mjs) :
//   npm install --no-save playwright && npx playwright install chromium
//   PULSE_URL=https://mspr-ten.vercel.app node --env-file=.env.local scripts/recette-e2e.mjs
//   Options : --viewport 1280|375 (une seule largeur), --out <dossier> (captures et résultats).
//
// ÉCRIT dans la base commune (préférences, objectifs, participations, défis). Avant chaque
// largeur, le script photographie les tables preferences, goals, participations et challenges ;
// après, il supprime les lignes ajoutées et restaure les lignes modifiées, puis vérifie que les
// quatre tables sont identiques à la photo. Il ne lance JAMAIS db:reset-data (qui supprime aussi
// les lignes hors seed de l'équipe) et ne touche pas à l'interrupteur 503 (REC-04 exclu).
// Sortie : une ligne par vérification ; code de sortie 1 si au moins une échoue.
import { chromium, request as pwRequest } from 'playwright';
import { createClient } from '@supabase/supabase-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const APP = (process.env.PULSE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const today = new Date().toISOString().slice(0, 10);
const OUT = arg('--out') || join(import.meta.dirname, '..', 'docs', 'recette', `${today}-e2e`);
const VIEWPORTS = { 1280: { width: 1280, height: 900 }, 375: { width: 375, height: 812 } };
const only = arg('--viewport');
const widths = only ? [only] : ['1280', '375'];

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('SUPABASE_URL et SUPABASE_SECRET_KEY requis (node --env-file=.env.local ...), pour remettre la base en état.');
  process.exit(2);
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const ALEX = { email: 'alex.martin@demo.healthaicoach.fr', password: 'DemoPassword!', name: 'Alex Martin', hello: 'Bonjour Alex.' };
const THOMAS = { email: 'thomas.roy@demo.healthaicoach.fr', password: 'DemoPassword!' };
const LEA = { email: 'lea.bernard@demo.healthaicoach.fr', password: 'AdminDemo!', name: 'Léa Bernard' };
const MSG = {
  invalid: 'Adresse e-mail ou mot de passe incorrect',
  disabled: 'Ce compte n’est plus autorisé à se connecter',
  expired: 'Session expirée',
};
const NEW_GOAL = 'Marcher 30 minutes';
const NEW_CHALLENGE = 'Marche du midi';

// ---------- base : photo et remise en état ----------
// Ordre de suppression : les participations avant les défis et objectifs qu'elles visent.
const TABLES = [['participations', 'participation_id'], ['goals', 'goal_id'], ['preferences', 'preference_id'], ['challenges', 'challenge_id']];

async function snapshot() {
  const snap = {};
  for (const [table, id] of TABLES) {
    const { data, error } = await db.from(table).select('*');
    if (error) throw new Error(`photo ${table} : ${error.message}`);
    snap[table] = new Map(data.map((r) => [r[id], r]));
  }
  return snap;
}

function diff(before, after) {
  const out = [];
  for (const [table] of TABLES) {
    const b = before[table], a = after[table];
    for (const k of a.keys()) if (!b.has(k)) out.push(`${table} +${k}`);
    for (const k of b.keys()) if (!a.has(k)) out.push(`${table} -${k}`);
    for (const [k, row] of b) if (a.has(k) && JSON.stringify(a.get(k)) !== JSON.stringify(row)) out.push(`${table} ~${k}`);
  }
  return out;
}

// Seules les lignes que la recette peut toucher sont remises en état : celles d'Alex et de Léa,
// chl-006 et le défi créé. Une ligne d'un coéquipier écrite pendant la passe n'est jamais
// supprimée ni écrasée : elle apparaît dans l'écart final (KO), à examiner à la main.
const OURS = new Set(['usr-10027', 'adm-10001']);
const ours = (table, row) => table === 'challenges'
  ? row.challenge_id === 'chl-006' || row.title === NEW_CHALLENGE
  : OURS.has(row.user_id);

async function restore(before) {
  const now = await snapshot();
  for (const [table, id] of TABLES) {
    const added = [...now[table].values()].filter((r) => !before[table].has(r[id]) && ours(table, r)).map((r) => r[id]);
    if (added.length) {
      const { error } = await db.from(table).delete().in(id, added);
      if (error) throw new Error(`remise en état ${table} (suppression) : ${error.message}`);
    }
  }
  for (const [table, id] of [...TABLES].reverse()) {
    const changed = [...before[table].values()].filter((r) => ours(table, r) && JSON.stringify(now[table].get(r[id])) !== JSON.stringify(r));
    if (changed.length) {
      const { error } = await db.from(table).upsert(changed, { onConflict: id });
      if (error) throw new Error(`remise en état ${table} (restauration) : ${error.message}`);
    }
  }
  return diff(before, await snapshot());
}

// ---------- vérifications ----------
const results = [];
let failed = 0;
let vp = '';
function check(id, label, ok, detail = '') {
  results.push({ viewport: vp, id, label, ok: !!ok, detail });
  if (!ok) failed++;
  console.log(`${ok ? 'OK' : 'KO'}  ${vp.padEnd(4)} ${id.padEnd(7)} ${label}${detail ? ` — ${detail}` : ''}`);
}
async function step(id, label, fn) {
  try { await fn(); } catch (err) { check(id, label, false, `exception : ${String(err.message).split('\n')[0]}`); }
}
const text = (page) => page.locator('body').innerText();
const shot = (page, name) => page.screenshot({ path: join(OUT, `${vp}-${name}.png`), fullPage: true }).catch(() => {});
const seen = (page, s, timeout = 20000) => page.getByText(s, { exact: false }).first().waitFor({ timeout });

async function gotoSpa(page, path, waitFor) {
  await page.goto(APP + path);
  if (waitFor) await seen(page, waitFor, 30000);
  await page.waitForTimeout(600);
}

async function loginForm(page, who, password = who.password) {
  if (!page.url().includes('/connexion')) await gotoSpa(page, '/connexion', 'Se connecter');
  await page.getByLabel(/^Adresse e-mail/).fill(who.email);
  await page.getByLabel(/^Mot de passe/).fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
}
async function alertText(page) {
  const a = page.getByRole('alert').first();
  await a.waitFor({ timeout: 20000 });
  await page.waitForTimeout(300);
  return (await a.innerText()).trim();
}
// Appel d'API avec les cookies de la page (session de l'utilisateur affiché).
async function api(page, method, path, body) {
  const r = await page.request.fetch(APP + path, { method, data: body, failOnStatusCode: false });
  let json = null; try { json = await r.json(); } catch {}
  return { status: r.status(), json };
}
async function openChallenge(page, title) {
  await page.getByRole('button', { name: new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first().click();
  await page.waitForTimeout(700);
}

// ---------- parcours ----------
async function runViewport(browser, width) {
  vp = width;
  const viewport = VIEWPORTS[width];
  const ctx = await browser.newContext({ viewport, locale: 'fr-FR' });
  const page = await ctx.newPage();

  // REC-02 / REC-03 / S1 : refus à la connexion, messages distincts du 401 et du 403.
  await step('REC-02', 'mauvais identifiants', async () => {
    await loginForm(page, ALEX, 'Mauvais!1');
    const m1 = await alertText(page);
    await page.reload(); await seen(page, 'Se connecter');
    await loginForm(page, { email: 'inconnu@demo.healthaicoach.fr', password: 'DemoPassword!' });
    const m2 = await alertText(page);
    check('REC-02', 'adresse connue / inconnue : même message, pas de session', m1 === m2 && m1.includes(MSG.invalid) && page.url().includes('/connexion'), m1.replace(/\s+/g, ' ').slice(0, 90));
  });
  await step('REC-03', 'compte désactivé', async () => {
    await page.reload(); await seen(page, 'Se connecter');
    await loginForm(page, THOMAS);
    const ma = await alertText(page);
    await page.reload(); await seen(page, 'Se connecter');
    await loginForm(page, THOMAS, 'Mauvais!1');
    const mb = await alertText(page);
    check('REC-03', 'Thomas : message « désactivé » ; mauvais mot de passe → message du 401', ma.includes(MSG.disabled) && mb.includes(MSG.invalid), ma.replace(/\s+/g, ' ').slice(0, 60));
    await shot(page, 'rec03-thomas');
  });
  await step('REC-S1', 'champs vides', async () => {
    await page.reload(); await seen(page, 'Se connecter');
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await page.waitForTimeout(500);
    const t = await text(page);
    check('REC-S1', 'champs vides : messages de formulaire', t.includes('Saisissez votre adresse e-mail.') && t.includes('Saisissez votre mot de passe.'));
  });

  // REC-01 / REC-05 : connexion d'Alex, session conservée au rechargement.
  await step('REC-01', 'connexion Alex', async () => {
    await loginForm(page, ALEX);
    await page.waitForURL('**/espace**', { timeout: 30000 });
    await seen(page, ALEX.hello, 30000);
    const t = await text(page);
    check('REC-01', 'Alex arrive dans son espace, sans lien d’administration', t.includes(ALEX.hello) && !/Administration/i.test(t));
    await shot(page, 'rec01-espace');
  });
  await step('REC-05', 'session', async () => {
    await page.reload(); await seen(page, ALEX.hello, 30000);
    const s = await api(page, 'GET', '/api/session');
    const leaks = s.json && ['accessToken', 'password', 'token'].some((k) => k in s.json);
    check('REC-05', 'rechargement : toujours connecté ; /api/session 200 sans jeton', page.url().includes('/espace') && s.status === 200 && s.json?.userId === 'usr-10027' && !leaks, `HTTP ${s.status}`);
  });

  // REC-10 : synthèse de progression (avant toute écriture).
  await step('REC-10', 'progression', async () => {
    await gotoSpa(page, '/espace/progression', 'Jours actifs');
    const t = (await text(page)).toLowerCase();
    const ok = ['Jours actifs', 'Série en cours', 'Atteindre 8000 pas', 'Pas encore de donnée cette semaine', 'Rien à afficher pour l’instant.', 'Aucun classement entre salariés.']
      .every((s) => t.includes(s.toLowerCase())) && /5\s*jours/.test(t) && /4\s*jours/.test(t) && !t.includes('samira');
    check('REC-10', 'métriques 5 et 4 jours, états vides explicites, aucun classement', ok);
    await shot(page, 'rec10-progression');
  });

  // REC-06 : préférences (MATIN → SOIR, conservé au rechargement).
  await step('REC-06', 'préférences', async () => {
    await gotoSpa(page, '/espace/preferences', 'Modifier mes préférences');
    const moment = page.getByRole('radiogroup', { name: 'Moment préféré' });
    const before = await moment.getByRole('radio', { name: 'Matin' }).getAttribute('aria-checked');
    await moment.getByRole('radio', { name: 'Soir' }).click();
    await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
    await seen(page, 'Préférences enregistrées');
    await page.reload(); await seen(page, 'Modifier mes préférences', 30000);
    const after = await page.getByRole('radiogroup', { name: 'Moment préféré' }).getByRole('radio', { name: 'Soir' }).getAttribute('aria-checked');
    check('REC-06', 'Matin initial, « Préférences enregistrées », Soir conservé', before === 'true' && after === 'true', `avant Matin=${before}, après Soir=${after}`);
  });

  // REC-S7 : thème hors liste refusé par l'API.
  await step('REC-S7', 'thème hors liste', async () => {
    const r = await api(page, 'PATCH', '/api/preferences', { themePrioritaire: 'YOGA' });
    check('REC-S7', 'thème YOGA → 400', r.status === 400, `HTTP ${r.status}`);
  });

  // REC-S8 puis REC-07 : objectif créé, progression, suspension.
  await step('REC-07', 'objectif', async () => {
    await gotoSpa(page, '/espace/objectifs', 'Mes objectifs');
    const neu = page.getByRole('button', { name: '+ Nouvel objectif' });
    if (await neu.isVisible().catch(() => false)) await neu.click();
    await page.getByLabel(/^Libellé/).fill(NEW_GOAL);
    await page.getByRole('radiogroup', { name: 'Catégorie' }).getByRole('radio', { name: 'Activité' }).click();
    await page.getByRole('radiogroup', { name: 'Unité' }).getByRole('radio', { name: 'min/jour', exact: true }).click();
    const target = page.getByLabel(/^Valeur cible/);
    const errs = [];
    for (const v of ['0', '-5', '']) {
      await target.fill(v);
      await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
      await page.waitForTimeout(600);
      const t = await text(page);
      errs.push(t.includes(v === '' ? 'Indiquez une valeur cible.' : 'Indiquez une valeur supérieure à 0.'));
    }
    check('REC-S8', 'cible 0, -5, vide : message près du champ', errs.every(Boolean), errs.join(','));
    await target.fill('30');
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await seen(page, 'Objectif créé');
    await page.getByRole('button', { name: `Mettre à jour la progression de ${NEW_GOAL}` }).click();
    await page.getByLabel(/^Nouvelle valeur/).fill('10');
    await page.getByRole('button', { name: 'Valider' }).click();
    await seen(page, 'Progression mise à jour');
    await page.getByRole('button', { name: `Suspendre ${NEW_GOAL}` }).click();
    await seen(page, 'Objectif suspendu');
    await page.reload(); await seen(page, NEW_GOAL, 30000);
    await page.waitForTimeout(600);
    const t = await text(page);
    const order = ['Atteindre 8000 pas', 'Dormir au moins 7 h 30', 'Faire 10 minutes de respiration', NEW_GOAL].map((s) => t.indexOf(s));
    const sorted = order.every((p, i) => p >= 0 && (i === 0 || p > order[i - 1]));
    check('REC-07', 'créé, 10 / 30, suspendu et conservé au rechargement, ordre de la liste', sorted && /10\s*\/\s*30\s*min\/jour/.test(t) && t.includes('Objectif suspendu : il reste consultable'), `positions ${order.join(',')}`);
    await shot(page, 'rec07-objectifs');
  });
  await step('REC-S8', 'progression négative, objectif clôturé', async () => {
    await page.getByRole('button', { name: 'Mettre à jour la progression de Atteindre 8000 pas' }).click();
    await page.getByLabel(/^Nouvelle valeur/).fill('-3');
    await page.getByRole('button', { name: 'Valider' }).click();
    await page.waitForTimeout(500);
    const t = await text(page);
    await page.getByRole('button', { name: 'Annuler' }).first().click();
    const closedActions = await page.getByRole('button', { name: /Faire 10 minutes de respiration/ }).count();
    check('REC-S8', 'progression -3 refusée ; goal-009 sans action', t.includes('Indiquez une valeur positive ou nulle.') && closedActions === 0, `actions sur goal-009 : ${closedActions}`);
  });

  // REC-S6 : objectif d'une autre personne.
  await step('REC-S6', 'objectif de Samira', async () => {
    const r = await api(page, 'PATCH', '/api/goals/goal-003', { label: 'Piraté' });
    const g = await api(page, 'GET', '/api/goals/goal-003');
    check('REC-S6', 'goal-003 : lecture et modification refusées (403/404)', [403, 404].includes(r.status) && [403, 404, 405].includes(g.status), `PATCH ${r.status}, GET ${g.status}`);
  });

  // REC-08, REC-09, REC-S3, S4, S5 : défis.
  await step('REC-08', 'défis', async () => {
    await gotoSpa(page, '/espace/defis', 'Défis collectifs');
    const t = await text(page);
    const titles = ['10 000 pas ensemble', 'Défi hydratation 7 jours', 'Semaine sommeil régulier', 'Pause respiration', '5 fruits et légumes', 'Bouger 30 minutes'];
    check('REC-08', '6 défis listés', titles.every((s) => t.includes(s)));
    await openChallenge(page, '5 fruits et légumes');
    await page.getByRole('button', { name: 'Rejoindre le défi' }).click();
    await seen(page, 'Défi rejoint');
    const again = await api(page, 'POST', '/api/challenges/chl-005/join');
    const { count } = await db.from('participations').select('participation_id', { count: 'exact', head: true }).eq('user_id', 'usr-10027').eq('challenge_id', 'chl-005').eq('status', 'ACTIVE');
    check('REC-08', 'chl-005 rejoint ; second envoi 409 ; une seule participation active', again.status === 409 && count === 1, `HTTP ${again.status}, actives ${count}`);
    await shot(page, 'rec08-defi');
  });
  const backToList = async () => {
    const back = page.getByRole('button', { name: 'Retour à la liste des défis' });
    if (await back.isVisible().catch(() => false)) { await back.click(); await page.waitForTimeout(400); }
  };
  await step('REC-09', 'défi clôturé', async () => {
    await backToList();
    await openChallenge(page, 'Pause respiration');
    const t = await text(page);
    const r = await api(page, 'POST', '/api/challenges/chl-004/join');
    const joinBtn = await page.getByRole('button', { name: /^Rejoindre/ }).count();
    check('REC-09', 'chl-004 consultable, sans bouton, inscription refusée', t.includes('Ce défi est terminé') && joinBtn === 0 && r.status === 409, `HTTP ${r.status}`);
  });
  await step('REC-S4', 'défi à venir', async () => {
    await backToList();
    await openChallenge(page, 'Semaine sommeil régulier');
    const t = await text(page);
    const r = await api(page, 'POST', '/api/challenges/chl-003/join');
    check('REC-S4', 'chl-003 : « inscriptions ouvriront », refus 409', t.includes('Les inscriptions ouvriront au lancement du défi.') && r.status === 409, `HTTP ${r.status}`);
  });
  await step('REC-S3', 'déjà inscrit', async () => {
    await backToList();
    await openChallenge(page, '10 000 pas ensemble');
    const joinBtn = await page.getByRole('button', { name: /^Rejoindre/ }).count();
    const r = await api(page, 'POST', '/api/challenges/chl-001/join');
    check('REC-S3', 'chl-001 : seule « Quitter » proposée, doublon refusé 409', joinBtn === 0 && r.status === 409, `HTTP ${r.status}`);
  });
  await step('REC-S5', 'rejoindre à nouveau puis quitter', async () => {
    await backToList();
    await openChallenge(page, 'Défi hydratation 7 jours');
    await page.getByRole('button', { name: 'Rejoindre à nouveau' }).click();
    await seen(page, 'Défi rejoint');
    await page.getByRole('button', { name: 'Quitter le défi' }).click();
    await page.getByRole('button', { name: 'Quitter', exact: true }).click();
    await seen(page, 'Vous avez quitté le défi');
    check('REC-S5', 'chl-002 : rejoint puis quitté', true);
  });

  // REC-12 : Alex refusé en administration (écran et API).
  await step('REC-12', 'USER refusé en admin', async () => {
    const res = await page.goto(APP + '/admin');
    const t = await text(page);
    const post = await api(page, 'POST', '/api/admin/challenges', { title: 'Intrus' });
    const anon = await pwRequest.newContext();
    const r0 = await anon.post(APP + '/api/admin/challenges', { data: { title: 'Intrus' }, failOnStatusCode: false });
    await anon.dispose();
    check('REC-12', '/admin 403 sans contenu admin ; API 403 (Alex), 401 (sans session)', res.status() === 403 && !t.includes('Créer un défi') && post.status === 403 && r0.status() === 401, `écran ${res.status()}, API ${post.status}/${r0.status()}`);
    await shot(page, 'rec12-refus');
  });

  // REC-S10 : session perdue pendant la navigation.
  await step('REC-S10', 'session perdue', async () => {
    await gotoSpa(page, '/espace', ALEX.hello);
    await ctx.clearCookies();
    const link = page.getByRole('link', { name: 'Mes objectifs' }).first();
    if (await link.isVisible().catch(() => false)) await link.click();
    else await page.getByRole('link', { name: /Objectifs/ }).first().click();
    await page.waitForURL('**/connexion**', { timeout: 20000 });
    await page.waitForTimeout(500);
    const t = await text(page);
    check('REC-S10', 'retour à la connexion avec « Session expirée », sans trace technique', t.includes(MSG.expired) && !/Error|stack|undefined|500/.test(t));
    await shot(page, 's10-session-expiree');
  });
  await ctx.close();

  // REC-11, S9, REC-13 : Léa.
  const lctx = await browser.newContext({ viewport, locale: 'fr-FR' });
  const lea = await lctx.newPage();
  await step('REC-11', 'accès admin', async () => {
    await loginForm(lea, LEA);
    // Arrivée sur /administration (application) : renvoi vers l'administration web par un bouton.
    await lea.waitForURL('**/administration', { timeout: 30000 });
    await seen(lea, 'Bonjour Léa.', 30000);
    const [popup] = await Promise.all([
      lctx.waitForEvent('page', { timeout: 8000 }).catch(() => null),
      lea.getByRole('button', { name: /Ouvrir l’administration web/ }).click(),
    ]);
    let popupUrl = null;
    if (popup) { await popup.waitForLoadState(); popupUrl = popup.url(); await popup.close(); }
    check('REC-11', 'Léa : « Bonjour Léa. » puis « Ouvrir l’administration web » vers /admin', /\/admin$/.test(popupUrl ?? ''), popupUrl ?? 'aucun onglet ouvert');
    await lea.goto(APP + '/admin');
    await seen(lea, 'Administration PULSE', 30000);
    const t = await text(lea);
    const rows = await lea.locator('table tbody tr').count();
    const consult = await lea.locator('table tbody tr', { hasText: 'Pause respiration' }).getByText('Consulter').count();
    check('REC-11', 'Administration PULSE, Léa Bernard, 6 défis, « Consulter » sur CLOSED, aucune donnée personnelle',
      t.includes(LEA.name) && t.includes('FUNCTIONAL_ADMIN') && rows === 6 && consult === 1 && !t.includes(ALEX.name), `${rows} lignes`);
    await shot(lea, 'rec11-admin');
  });
  await step('REC-S9', 'saisies refusées', async () => {
    const { count: n0 } = await db.from('challenges').select('challenge_id', { count: 'exact', head: true });
    await lea.goto(APP + '/admin/defis/nouveau');
    await lea.locator('#targetValue').fill('0');
    await lea.locator('#startDate').fill('2026-12-10');
    await lea.locator('#endDate').fill('2026-12-01');
    await lea.getByRole('button', { name: 'Créer le défi' }).click();
    await lea.waitForTimeout(800);
    const invalid = await lea.locator('[aria-invalid="true"]').count();
    const { count: n1 } = await db.from('challenges').select('challenge_id', { count: 'exact', head: true });
    await lea.goto(APP + '/admin/defis/chl-004');
    const t = await text(lea);
    const form = await lea.locator('form').count();
    check('REC-S9', 'titre vide, cible 0, fin avant début refusés champ par champ ; chl-004 non modifiable',
      invalid >= 3 && n0 === n1 && t.includes('Ce défi est clôturé') && form === 0, `${invalid} champs en erreur, défis ${n0}→${n1}`);
  });
  await step('REC-13', 'modifier et créer un défi', async () => {
    await lea.goto(APP + '/admin/defis/chl-006');
    await lea.locator('#description').fill('Description modifiée par la recette e2e (campagne 5).');
    await lea.getByRole('button', { name: 'Enregistrer les modifications' }).click();
    await seen(lea, 'Le défi a été modifié.');
    await lea.goto(APP + '/admin/defis/nouveau');
    await lea.locator('#title').fill(NEW_CHALLENGE);
    await lea.locator('#category').selectOption('ACTIVITE');
    await lea.locator('#status').selectOption('OPEN');
    await lea.locator('#description').fill('Vingt minutes de marche à la pause de midi.');
    await lea.locator('#startDate').fill('2026-12-01');
    await lea.locator('#endDate').fill('2026-12-07');
    await lea.locator('#targetValue').fill('20');
    await lea.locator('#unit').selectOption('min/jour');
    await lea.getByRole('button', { name: 'Créer le défi' }).click();
    await seen(lea, 'Le défi a été créé.');
    await lea.reload(); await seen(lea, NEW_CHALLENGE);
    const row = await lea.locator('table tbody tr', { hasText: NEW_CHALLENGE }).innerText();
    check('REC-13', 'chl-006 modifié ; « Marche du midi » créé, présent après rechargement', /OPEN/.test(row) && /Modifier/.test(row), row.replace(/\s+/g, ' '));
    await shot(lea, 'rec13-admin');
  });
  await lctx.close();

  // REC-13 (suite) : Alex voit le nouveau défi et le rejoint.
  const actx = await browser.newContext({ viewport, locale: 'fr-FR' });
  const alex = await actx.newPage();
  await step('REC-13', 'Alex rejoint le nouveau défi', async () => {
    await loginForm(alex, ALEX);
    await alex.waitForURL('**/espace**', { timeout: 30000 });
    await gotoSpa(alex, '/espace/defis', NEW_CHALLENGE);
    await openChallenge(alex, NEW_CHALLENGE);
    await alex.getByRole('button', { name: 'Rejoindre le défi' }).click();
    await seen(alex, 'Défi rejoint');
    check('REC-13', 'Alex voit « Marche du midi » ouvert et le rejoint', true);
  });
  await actx.close();
}

// ---------- programme ----------
mkdirSync(OUT, { recursive: true });
const health = await fetch(APP + '/api/health').then((r) => r.json()).catch(() => null);
console.log(`PULSE ${APP} · santé ${JSON.stringify(health)} · captures ${OUT}`);
const browser = await chromium.launch();
try {
  for (const width of widths) {
    const before = await snapshot();
    try {
      await runViewport(browser, width);
    } finally {
      const left = await restore(before);
      check('BASE', 'base remise dans son état d’avant la passe', left.length === 0, left.join(' ') || 'tables identiques à la photo');
    }
  }
} finally {
  await browser.close();
}
writeFileSync(join(OUT, 'resultats.json'), JSON.stringify({ app: APP, date: new Date().toISOString(), failed, results }, null, 2));
console.log(failed ? `\n${failed} vérification(s) en échec.` : '\nToutes les vérifications sont conformes.');
process.exit(failed ? 1 : 0);
