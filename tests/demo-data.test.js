// ANO-02 : les données de démo du front doivent rester alignées sur HAC-DATA-001
// (db/seed-data.json). Un type de métrique tronqué (WEEKLY_ACT, STREAK_DAY) rendait la
// synthèse vide à l'écran (REC-10).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEMO_DATA } from '../mobile/src/api/demoData.js';

const seed = JSON.parse(readFileSync(new URL('../db/seed-data.json', import.meta.url), 'utf8'));
// Collecte tous les metricType, où qu'ils soient dans la structure.
function collect(node, found = new Set()) {
  if (Array.isArray(node)) node.forEach((n) => collect(n, found));
  else if (node && typeof node === 'object') {
    if (typeof node.metricType === 'string') found.add(node.metricType);
    Object.values(node).forEach((n) => collect(n, found));
  }
  return found;
}

test('ANO-02 : les types de métriques de démo existent dans le jeu de données officiel', () => {
  const officiel = collect(seed.metrics);
  const demo = collect(DEMO_DATA);
  assert.ok(demo.size > 0, 'aucune métrique de démo trouvée');
  for (const type of demo) {
    assert.ok(officiel.has(type), `type de métrique inconnu : ${type}`);
  }
});

test('ANO-02 : REC-10 attend WEEKLY_ACTIVE_DAYS et STREAK_DAYS pour Alex', () => {
  const demo = JSON.stringify(DEMO_DATA);
  assert.ok(demo.includes('"WEEKLY_ACTIVE_DAYS"') && demo.includes('"STREAK_DAYS"'));
  assert.ok(!/"WEEKLY_ACT"|"STREAK_DAY"/.test(demo), 'type tronqué présent');
});
