// Mesure d'accessibilité de l'espace utilisateur (M3) : axe-core (WCAG 2.0 / 2.1, A et AA) sur
// chaque écran, à 375 px et 1280 px, plus un parcours clavier. Résultats : docs/accessibilite.md.
// Lecture seule : aucune donnée métier n'est modifiée (seule la connexion crée une session).
//
// Outils de mesure, volontairement hors des dépendances du projet :
//   npm install --no-save playwright axe-core && npx playwright install chromium
//   npm run build && npm start                  # dans un autre terminal
//   node scripts/a11y-front.mjs                 # ou PULSE_URL=https://... node scripts/a11y-front.mjs
// Code de sortie 1 s'il reste une violation ou un contrôle clavier en échec.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const APP = (process.env.PULSE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const out = [];

const browser = await chromium.launch();
async function audit(page, name) {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return {
      violations: res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes.slice(0, 3).map((x) => (x.failureSummary || '').split('\n').slice(-1)[0] + ' @ ' + x.html.slice(0, 120)) })),
      passes: res.passes.length,
      contrastChecked: (res.passes.find((p) => p.id === 'color-contrast')?.nodes.length ?? 0),
    };
  });
  out.push({ name, ...r });
}

for (const [label, viewport] of [['375', { width: 375, height: 812 }], ['1280', { width: 1280, height: 900 }]]) {
  const ctx = await browser.newContext({ viewport, locale: 'fr-FR' });
  const page = await ctx.newPage();
  await page.goto(APP + '/connexion');
  await page.waitForFunction(() => document.body.innerText.includes('Se connecter'));
  await page.waitForTimeout(500);
  await audit(page, `${label} connexion`);
  // état d'erreur affiché
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForTimeout(400);
  await audit(page, `${label} connexion (champs vides)`);

  await page.getByLabel(/^Adresse e-mail/).fill('alex.martin@demo.healthaicoach.fr');
  await page.getByLabel(/^Mot de passe/).fill('DemoPassword!');
  await page.keyboard.press('Enter'); // envoi au clavier
  await page.waitForURL('**/espace', { timeout: 30000 });
  out.push({ name: `${label} envoi du formulaire avec Entrée`, ok: true });
  for (const [path, title] of [['/espace', null], ['/espace/objectifs', 'Mes objectifs'], ['/espace/defis', 'Défis collectifs'],
    ['/espace/progression', 'Ma progression'], ['/espace/preferences', 'Mes préférences']]) {
    await page.goto(APP + path);
    if (title) await page.getByRole('heading', { name: title }).first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(1200);
    await audit(page, `${label} ${path}`);
  }
  // Clavier sur Préférences : le bouton d'enregistrement est atteignable avec Tab.
  let reached = false;
  for (let i = 0; i < 60 && !reached; i++) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => /Enregistrer/.test(document.activeElement?.innerText || document.activeElement?.getAttribute('aria-label') || ''));
  }
  out.push({ name: `${label} préférences : « Enregistrer » atteint au clavier`, ok: reached });
  await page.getByRole('button', { name: /Déconnexion/ }).first().click();
  await ctx.close();
}
await browser.close();

let total = 0;
for (const r of out) {
  if ('ok' in r) { console.log(`${r.ok ? 'OK ' : 'KO '} ${r.name}`); continue; }
  total += r.violations.length;
  console.log(`${r.violations.length ? 'KO ' : 'OK '} ${r.name} — ${r.passes} règles OK, ${r.contrastChecked} textes contrôlés en contraste, ${r.violations.length} violation(s)`);
  for (const v of r.violations) console.log(`     ${v.impact} ${v.id} ×${v.n}\n       ${v.ex.join('\n       ')}`);
}
console.log(`\nviolations totales : ${total}`);
if (total > 0 || out.some((r) => r.ok === false)) process.exitCode = 1;
