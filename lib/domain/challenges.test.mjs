// Tests des défis côté utilisateur (F4) : RG-CHAL, cas de démo de HAC-DATA-001 (REC-08, REC-09,
// REC-S3 à S5) au niveau service et API, avec un client auth simulé et un stockage en mémoire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createChallengeService, createInMemoryChallengeRepository, latestParticipation, joinRefusal } from './challenges.mjs';
import { createChallengeRoutes } from '../challenges/routes.js';
import { authErrors } from '../../auth/errors.js';

const DATA = JSON.parse(readFileSync(new URL('../../db/seed-data.json', import.meta.url), 'utf8'));
const ALEX = { userId: 'usr-10027', role: 'USER' };
const LEA = { userId: 'adm-10001', role: 'FUNCTIONAL_ADMIN' };
const IDENTITIES = { 'jeton-alex': ALEX, 'jeton-lea': LEA };
const fakeClient = { me: async (token) => IDENTITIES[token] ?? Promise.reject(authErrors.invalidToken()) };

// Défis tels que le dépôt Supabase les renvoie : sans createdBy.
const CHALLENGES = DATA.challenges.map(({ createdBy: _c, ...c }) => c);

function setup(client = fakeClient) {
  const repository = createInMemoryChallengeRepository({ challenges: CHALLENGES, participations: DATA.participations });
  const service = createChallengeService({ repository });
  let calls = 0;
  const routes = createChallengeRoutes({ getService: () => { calls++; return service; }, getClient: () => client });
  return { routes, service, repository, calls: () => calls };
}

const call = (route, token, { method = 'GET', id } = {}) => route(
  new Request('http://pulse/api/challenges', { method, headers: token ? { authorization: `Bearer ${token}` } : {} }),
  { params: Promise.resolve({ id }) },
);
const activeOf = (repository, userId, challengeId) =>
  repository.dump().filter((p) => p.userId === userId && p.challengeId === challengeId && p.status === 'ACTIVE');

// ------------------------------------------------------------------ règles (module pur)

test('la participation retenue est la plus récente', () => {
  const parts = [
    { participationId: 'a', challengeId: 'chl-002', status: 'LEFT' },
    { participationId: 'b', challengeId: 'chl-001', status: 'ACTIVE' },
    { participationId: 'c', challengeId: 'chl-002', status: 'ACTIVE' },
  ];
  assert.equal(latestParticipation(parts, 'chl-002').participationId, 'c');
  assert.equal(latestParticipation(parts, 'chl-005'), null);
});

test('RG-CHAL-03 à 05 : on ne rejoint qu\'un défi OPEN, sans doublon', () => {
  assert.equal(joinRefusal({ status: 'OPEN' }, null), null);
  assert.equal(joinRefusal({ status: 'OPEN' }, { status: 'LEFT' }), null);
  assert.equal(joinRefusal({ status: 'OPEN' }, { status: 'COMPLETED' }), null);
  assert.equal(joinRefusal({ status: 'OPEN' }, { status: 'ACTIVE' }).code, 'ALREADY_JOINED');
  assert.equal(joinRefusal({ status: 'UPCOMING' }, null).code, 'CHALLENGE_UPCOMING');
  assert.equal(joinRefusal({ status: 'CLOSED' }, null).code, 'CHALLENGE_CLOSED');
});

// ------------------------------------------------------------------ cas de démo (service)

test('US-CHAL-01 : 6 défis listés avec la participation d\'Alex, sans autre participant', async () => {
  const { service } = setup();
  const list = await service.list(ALEX);
  assert.deepEqual(list.map((c) => c.challengeId), ['chl-001', 'chl-002', 'chl-003', 'chl-004', 'chl-005', 'chl-006']);
  const mine = Object.fromEntries(list.map((c) => [c.challengeId, c.myParticipation?.status ?? null]));
  assert.deepEqual(mine, { 'chl-001': 'ACTIVE', 'chl-002': 'LEFT', 'chl-003': null, 'chl-004': 'COMPLETED', 'chl-005': null, 'chl-006': null });
  const text = JSON.stringify(list);
  for (const other of ['usr-10028', 'usr-10030', 'usr-10031', 'part-002', 'userId']) assert.ok(!text.includes(other), other);
});

test('US-CHAL-02 : UPCOMING et CLOSED restent consultables', async () => {
  const { service } = setup();
  assert.equal((await service.get(ALEX, 'chl-003')).status, 'UPCOMING');
  const closed = await service.get(ALEX, 'chl-004');
  assert.equal(closed.status, 'CLOSED');
  assert.equal(closed.myParticipation.status, 'COMPLETED');
  await assert.rejects(service.get(ALEX, 'chl-999'), { code: 'CHALLENGE_NOT_FOUND', status: 404 });
});

test('REC-08 : Alex rejoint chl-005 ; répéter l\'action ne crée pas de doublon', async () => {
  const { service, repository } = setup();
  const p = await service.join(ALEX, 'chl-005');
  assert.equal(p.status, 'ACTIVE');
  assert.equal(p.progressValue, 0);
  await assert.rejects(service.join(ALEX, 'chl-005'), { code: 'ALREADY_JOINED', status: 409 });
  assert.equal(activeOf(repository, ALEX.userId, 'chl-005').length, 1);
  assert.equal((await service.get(ALEX, 'chl-005')).myParticipation.participationId, p.participationId);
});

test('REC-S3 : chl-001, Alex déjà inscrit (part-001) : refus, pas de doublon', async () => {
  const { service, repository } = setup();
  await assert.rejects(service.join(ALEX, 'chl-001'), { code: 'ALREADY_JOINED' });
  assert.deepEqual(activeOf(repository, ALEX.userId, 'chl-001').map((p) => p.participationId), ['part-001']);
});

test('REC-09 / REC-S4 : chl-004 (CLOSED) et chl-003 (UPCOMING) refusés, rien de créé', async () => {
  const { service, repository } = setup();
  const before = repository.dump();
  await assert.rejects(service.join(ALEX, 'chl-004'), { code: 'CHALLENGE_CLOSED', status: 409 });
  await assert.rejects(service.join(ALEX, 'chl-003'), { code: 'CHALLENGE_UPCOMING', status: 409 });
  await assert.rejects(service.join(ALEX, 'chl-006'), { code: 'CHALLENGE_UPCOMING' });
  assert.deepEqual(repository.dump(), before); // part-007 (COMPLETED) inchangée
});

test('REC-S5 : chl-002 après LEFT : nouvelle participation, la LEFT est conservée, puis quitter', async () => {
  const { service, repository } = setup();
  const joined = await service.join(ALEX, 'chl-002');
  assert.notEqual(joined.participationId, 'part-006');
  const rows = repository.dump().filter((p) => p.userId === ALEX.userId && p.challengeId === 'chl-002');
  assert.deepEqual(rows.map((p) => [p.participationId, p.status]), [['part-006', 'LEFT'], [joined.participationId, 'ACTIVE']]);

  const left = await service.leave(ALEX, 'chl-002');
  assert.equal(left.participationId, joined.participationId);
  assert.equal(left.status, 'LEFT');
  await assert.rejects(service.leave(ALEX, 'chl-002'), { code: 'NOT_PARTICIPATING', status: 409 });
});

test('quitter sans participation ACTIVE : refus (chl-005 jamais rejoint, chl-004 COMPLETED)', async () => {
  const { service } = setup();
  await assert.rejects(service.leave(ALEX, 'chl-005'), { code: 'NOT_PARTICIPATING' });
  await assert.rejects(service.leave(ALEX, 'chl-004'), { code: 'NOT_PARTICIPATING' });
  await assert.rejects(service.leave(ALEX, 'chl-999'), { code: 'CHALLENGE_NOT_FOUND' });
});

test('inscriptions simultanées : l\'index unique tranche, la seconde reçoit ALREADY_JOINED', async () => {
  const { service, repository } = setup();
  const results = await Promise.allSettled([service.join(ALEX, 'chl-005'), service.join(ALEX, 'chl-005')]);
  assert.deepEqual(results.map((r) => r.status).sort(), ['fulfilled', 'rejected']);
  assert.equal(results.find((r) => r.status === 'rejected').reason.code, 'ALREADY_JOINED');
  assert.equal(activeOf(repository, ALEX.userId, 'chl-005').length, 1);
});

test('quitter ne touche que sa propre participation', async () => {
  const { service, repository } = setup();
  await service.leave(ALEX, 'chl-001');
  const chl001 = repository.dump().filter((p) => p.challengeId === 'chl-001');
  assert.deepEqual(chl001.map((p) => [p.userId, p.status]), [['usr-10027', 'LEFT'], ['usr-10028', 'ACTIVE'], ['usr-10030', 'ACTIVE']]);
});

// ------------------------------------------------------------------ routes (auth de M1)

test('sans jeton ou jeton invalide : 401, aucun accès au service', async () => {
  const { routes, calls } = setup();
  for (const token of [undefined, 'inconnu']) {
    assert.equal((await call(routes.list, token)).status, 401);
    assert.equal((await call(routes.join, token, { method: 'POST', id: 'chl-005' })).status, 401);
  }
  assert.equal(calls(), 0);
});

test('API : rejoindre 201 puis 409 ALREADY_JOINED, refus CLOSED au format {code, message}', async () => {
  const { routes } = setup();
  assert.equal((await call(routes.join, 'jeton-alex', { method: 'POST', id: 'chl-005' })).status, 201);
  const again = await call(routes.join, 'jeton-alex', { method: 'POST', id: 'chl-005' });
  assert.equal(again.status, 409);
  assert.equal((await again.json()).code, 'ALREADY_JOINED');
  const closed = await call(routes.join, 'jeton-alex', { method: 'POST', id: 'chl-004' });
  assert.deepEqual(Object.keys(await closed.json()).sort(), ['code', 'message']);
});

test('API : un admin consulte et rejoint pour lui-même', async () => {
  const { routes, repository } = setup();
  assert.equal((await call(routes.get, 'jeton-lea', { id: 'chl-003' })).status, 200);
  assert.equal((await call(routes.join, 'jeton-lea', { method: 'POST', id: 'chl-005' })).status, 201);
  assert.equal(activeOf(repository, LEA.userId, 'chl-005').length, 1);
  assert.equal(activeOf(repository, ALEX.userId, 'chl-005').length, 0);
});
