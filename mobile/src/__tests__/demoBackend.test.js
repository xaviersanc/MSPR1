// Faux backend de démonstration : données d'Alex (métriques corrigées) et règles F2 à F5.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as demo from '../api/demoBackend.js';

const ALEX = 'usr-10027';
let store;
beforeEach(() => {
  store = new Map();
  demo.setDemoStorage({ getItem: async (k) => store.get(k) ?? null, setItem: async (k, v) => { store.set(k, v); } });
  demo.setDemoLatency(0);
});

const rejects = (p, status, code) => assert.rejects(p, (e) => e.status === status && e.code === code);

test('progression d’Alex : métriques WEEKLY_ACTIVE_DAYS et STREAK_DAYS (bug de l’audit corrigé)', async () => {
  const s = await demo.progressSummary(ALEX);
  const types = s.metrics.map((m) => m.metricType).sort();
  assert.deepEqual(types, ['STREAK_DAYS', 'WEEKLY_ACTIVE_DAYS']);
  assert.equal(s.metrics.find((m) => m.metricType === 'STREAK_DAYS').value, 4);
  assert.deepEqual(s.period, { start: '2026-02-09', end: '2026-02-15' });
  assert.deepEqual(s.counts, { activeGoals: 2, activeParticipations: 1 });
});

test('F2 : valeur hors liste refusée en 400, enregistrement conservé', async () => {
  await rejects(demo.updatePreferences(ALEX, { themePrioritaire: 'YOGA' }), 400, 'VALIDATION_ERROR');
  await demo.updatePreferences(ALEX, { themePrioritaire: 'SOMMEIL' });
  assert.equal((await demo.getPreferences(ALEX)).themePrioritaire, 'SOMMEIL');
  await rejects(demo.getPreferences('usr-inconnu'), 404, 'PREFERENCES_NOT_FOUND');
});

test('F3 : création ACTIVE, cible > 0, transitions, CLOSED non modifiable', async () => {
  await rejects(demo.createGoal(ALEX, { label: 'x', category: 'ACTIVITE', targetValue: 0, unit: 'pas/jour' }), 400, 'VALIDATION_ERROR');
  const g = await demo.createGoal(ALEX, { label: 'Marcher', category: 'ACTIVITE', targetValue: 5000, unit: 'pas/jour' });
  assert.equal(g.status, 'ACTIVE');
  await rejects(demo.updateGoalProgress(ALEX, g.goalId, -1), 400, 'VALIDATION_ERROR');
  await demo.changeGoalStatus(ALEX, g.goalId, 'SUSPENDED');
  await rejects(demo.changeGoalStatus(ALEX, g.goalId, 'SUSPENDED'), 409, 'GOAL_TRANSITION_NOT_ALLOWED');
  await demo.changeGoalStatus(ALEX, g.goalId, 'CLOSED');
  await rejects(demo.updateGoal(ALEX, g.goalId, { label: 'y', category: 'ACTIVITE', targetValue: 1, unit: 'pas/jour' }), 409, 'GOAL_NOT_EDITABLE');
});

test('F4 : cas de démo chl-001 à chl-005', async () => {
  await rejects(demo.joinChallenge(ALEX, 'chl-001'), 409, 'ALREADY_JOINED'); // déjà ACTIVE
  const rejoined = await demo.joinChallenge(ALEX, 'chl-002'); // après LEFT : nouvelle participation
  assert.equal(rejoined.status, 'ACTIVE');
  await rejects(demo.joinChallenge(ALEX, 'chl-003'), 409, 'CHALLENGE_UPCOMING');
  await rejects(demo.joinChallenge(ALEX, 'chl-004'), 409, 'CHALLENGE_CLOSED');
  await demo.joinChallenge(ALEX, 'chl-005');
  await demo.leaveChallenge(ALEX, 'chl-005');
  await rejects(demo.leaveChallenge(ALEX, 'chl-005'), 409, 'NOT_PARTICIPATING');
  const list = await demo.listChallenges(ALEX);
  assert.equal(list.find((c) => c.challengeId === 'chl-005').myParticipation.status, 'LEFT');
});
