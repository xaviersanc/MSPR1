// Tests de la synthèse de progression (F5) : REC-10, état vide explicite, aucune donnée d'un
// autre salarié, avec un client auth simulé et un stockage en mémoire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProgressService, createInMemoryProgressRepository } from './progress.mjs';
import { createProgressRoutes } from '../progress/routes.js';
import { authErrors } from '../../auth/errors.js';

const DATA = JSON.parse(readFileSync(new URL('../../db/seed-data.json', import.meta.url), 'utf8'));
const ALEX = { userId: 'usr-10027', role: 'USER' };
const fakeClient = { me: async (token) => (token === 'jeton-alex' ? ALEX : Promise.reject(authErrors.invalidToken())) };
const downClient = { me: async () => { throw authErrors.unavailable(); } };

function setup(data = DATA, client = fakeClient) {
  const repository = createInMemoryProgressRepository({
    metrics: data.metrics, goals: data.goals, participations: data.participations,
    challenges: data.challenges.map(({ createdBy: _c, ...c }) => c),
  });
  const service = createProgressService({ repository });
  let calls = 0;
  const routes = createProgressRoutes({ getService: () => { calls++; return service; }, getClient: () => client });
  return { service, routes, calls: () => calls };
}
const get = (routes, token) => routes.summary(new Request('http://pulse/api/progress', { headers: token ? { authorization: `Bearer ${token}` } : {} }));

test('REC-10 : synthèse d\'Alex (métriques, objectifs, participations)', async () => {
  const s = await setup().service.summary(ALEX);
  assert.deepEqual(s.period, { start: '2026-02-09', end: '2026-02-15' });
  assert.deepEqual(s.metrics.map((m) => [m.metricId, m.metricType, m.value]), [['met-001', 'WEEKLY_ACTIVE_DAYS', 5], ['met-002', 'STREAK_DAYS', 4]]);
  assert.deepEqual(s.goals.map((g) => [g.goalId, g.status]), [['goal-001', 'ACTIVE'], ['goal-002', 'ACTIVE'], ['goal-009', 'CLOSED']]);
  assert.deepEqual(s.participations.map((p) => [p.challengeId, p.status, p.progressValue]),
    [['chl-001', 'ACTIVE', 7800], ['chl-002', 'LEFT', 1.7], ['chl-004', 'COMPLETED', 2]]);
  assert.equal(s.participations[0].title, '10 000 pas ensemble');
  assert.equal(s.participations[0].unit, 'pas/jour');
  assert.deepEqual(s.counts, { activeGoals: 2, activeParticipations: 1 });
});

test('REC-10 : WELLBEING_CHECKINS et HYDRATION_DAYS absents → état vide, pas une erreur', async () => {
  const s = await setup().service.summary(ALEX);
  assert.ok(s.missingMetrics.includes('WELLBEING_CHECKINS'));
  assert.ok(s.missingMetrics.includes('HYDRATION_DAYS'));
  assert.ok(!s.missingMetrics.includes('STREAK_DAYS'));
});

test('RG-PROG-01 et 04 : aucune donnée d\'un autre salarié, aucun classement', async () => {
  const text = JSON.stringify(await setup().service.summary(ALEX));
  for (const other of ['usr-10028', 'usr-10030', 'usr-10031', 'Samira', 'part-002', 'part-003', 'met-003', 'goal-003', 'userId']) {
    assert.ok(!text.includes(other), other);
  }
});

test('utilisateur sans aucune donnée : synthèse vide, pas d\'erreur', async () => {
  const s = await setup({ ...DATA, metrics: [], goals: [], participations: [] }).service.summary(ALEX);
  assert.equal(s.period, null);
  assert.deepEqual([s.metrics, s.goals, s.participations], [[], [], []]);
  assert.equal(s.missingMetrics.length, 6);
  assert.deepEqual(s.counts, { activeGoals: 0, activeParticipations: 0 });
});

test('API : 200 avec jeton, 401 sans, 503 si l\'auth est indisponible', async () => {
  const { routes, calls } = setup();
  assert.equal((await get(routes, 'jeton-alex')).status, 200);
  assert.equal((await get(routes)).status, 401);
  assert.equal(calls(), 1);
  const down = setup(DATA, downClient);
  assert.equal((await get(down.routes, 'jeton-alex')).status, 503);
  assert.equal(down.calls(), 0);
});
