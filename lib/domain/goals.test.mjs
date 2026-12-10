// Tests des objectifs (F3) : règles RG-GOAL, isolation entre utilisateurs, REC-07 et REC-S8
// au niveau API, avec un client auth simulé et un stockage en mémoire (sans Next.js ni Supabase).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateGoalCreation, validateGoalPatch, isValidProgress, canTransition, createGoalService, createInMemoryGoalRepository } from './goals.mjs';
import { createGoalRoutes } from '../goals/routes.js';
import { authErrors } from '../../auth/errors.js';

const DATA = JSON.parse(readFileSync(new URL('../../db/seed-data.json', import.meta.url), 'utf8'));
const ALEX = { userId: 'usr-10027', role: 'USER' };
const SAMIRA = { userId: 'usr-10028', role: 'USER' };
const IDENTITIES = { 'jeton-alex': ALEX, 'jeton-samira': SAMIRA };
const fakeClient = { me: async (token) => IDENTITIES[token] ?? Promise.reject(authErrors.invalidToken()) };
const downClient = { me: async () => { throw authErrors.unavailable(); } };

const WALK = { label: 'Marcher 30 minutes', category: 'ACTIVITE', targetValue: 30, unit: 'min/jour' };

function setup(client = fakeClient) {
  const repository = createInMemoryGoalRepository(DATA.goals);
  const service = createGoalService({ repository, now: () => '2026-12-04' });
  let calls = 0;
  const routes = createGoalRoutes({ getService: () => { calls++; return service; }, getClient: () => client });
  return { routes, service, repository, calls: () => calls };
}

const call = (route, token, { method = 'GET', body, id } = {}) => route(
  new Request('http://pulse/api/goals', {
    method,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
    body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)),
  }),
  { params: Promise.resolve({ id }) },
);

// ------------------------------------------------------------------ règles (module pur)

test('RG-GOAL-02 : libellé, catégorie, cible > 0 et unité sont obligatoires', () => {
  assert.deepEqual(validateGoalCreation({ ...WALK, label: '  Marcher 30 minutes  ' }), { ok: true, goal: WALK });
  const refused = [
    { ...WALK, label: '' }, { ...WALK, label: '   ' }, { ...WALK, label: undefined }, { ...WALK, label: 'x'.repeat(201) },
    { ...WALK, category: 'YOGA' }, { ...WALK, category: undefined },
    { ...WALK, targetValue: 0 }, { ...WALK, targetValue: -5 }, { ...WALK, targetValue: '30' }, { ...WALK, targetValue: Number.NaN },
    { ...WALK, unit: 'km' }, { ...WALK, unit: undefined },
  ];
  for (const input of refused) assert.equal(validateGoalCreation(input).ok, false, JSON.stringify(input));
  for (const input of [null, [], 'texte', {}]) assert.equal(validateGoalCreation(input).ok, false);
});

test('création : les champs fixés par le serveur sont ignorés', () => {
  const result = validateGoalCreation({ ...WALK, goalId: 'goal-001', userId: 'usr-10028', status: 'CLOSED', currentValue: 99 });
  assert.deepEqual(result, { ok: true, goal: WALK });
});

test('modification partielle : seuls les champs présents sont contrôlés', () => {
  assert.deepEqual(validateGoalPatch({ targetValue: 45, userId: 'usr-10028' }), { ok: true, changes: { targetValue: 45 } });
  assert.equal(validateGoalPatch({ targetValue: 0 }).ok, false);
  assert.equal(validateGoalPatch({}).ok, false);
  assert.equal(validateGoalPatch({ status: 'ACTIVE' }).ok, false); // l'état ne se change pas par là
});

test('RG-GOAL-08 : progression jamais négative ; dépasser la cible est accepté', () => {
  for (const v of [0, 10, 7.1, 165]) assert.equal(isValidProgress(v), true, String(v));
  for (const v of [-1, -0.5, '10', null, undefined, Number.POSITIVE_INFINITY]) assert.equal(isValidProgress(v), false, String(v));
});

test('cycle de vie : ACTIVE → SUSPENDED → CLOSED, pas de retour en arrière', () => {
  assert.equal(canTransition('ACTIVE', 'SUSPENDED'), true);
  assert.equal(canTransition('ACTIVE', 'CLOSED'), true);
  assert.equal(canTransition('SUSPENDED', 'CLOSED'), true);
  assert.equal(canTransition('SUSPENDED', 'ACTIVE'), false); // pas de réactivation en V1
  assert.equal(canTransition('CLOSED', 'ACTIVE'), false);
  assert.equal(canTransition('CLOSED', 'SUSPENDED'), false);
  assert.equal(canTransition('ACTIVE', 'ACTIVE'), false);
});

// ------------------------------------------------------------------ service

test('REC-07 : créer, mettre à jour la progression puis suspendre', async () => {
  const { service } = setup();
  const created = await service.create(ALEX, WALK);
  assert.equal(created.status, 'ACTIVE');
  assert.equal(created.currentValue, 0);
  assert.equal(created.startDate, '2026-12-04');

  const list = await service.list(ALEX);
  assert.deepEqual(list.map((g) => g.goalId), ['goal-001', 'goal-002', 'goal-009', created.goalId]);
  assert.ok(list.every((g) => !('userId' in g)), 'userId jamais renvoyé');

  assert.equal((await service.updateProgress(ALEX, created.goalId, { currentValue: 10 })).currentValue, 10);
  const suspended = await service.changeStatus(ALEX, created.goalId, { status: 'SUSPENDED' });
  assert.equal(suspended.status, 'SUSPENDED');
  assert.equal((await service.get(ALEX, created.goalId)).status, 'SUSPENDED'); // toujours consultable
});

test('SUSPENDED : consultable et clôturable, mais ni modifiable ni progression', async () => {
  const { service } = setup();
  // goal-004 : objectif SUSPENDED de Samira (HAC-DATA-001).
  await assert.rejects(service.update(SAMIRA, 'goal-004', { targetValue: 5 }), { code: 'GOAL_NOT_EDITABLE', status: 409 });
  await assert.rejects(service.updateProgress(SAMIRA, 'goal-004', { currentValue: 1 }), { code: 'GOAL_NOT_EDITABLE' });
  await assert.rejects(service.changeStatus(SAMIRA, 'goal-004', { status: 'SUSPENDED' }), { code: 'GOAL_TRANSITION_NOT_ALLOWED' });
  const closed = await service.changeStatus(SAMIRA, 'goal-004', { status: 'CLOSED' });
  assert.equal(closed.status, 'CLOSED');
});

test('REC-S8 / RG-GOAL-07 : CLOSED n\'est plus modifiable (goal-009)', async () => {
  const { service, repository } = setup();
  const before = await repository.findByUser(ALEX.userId, 'goal-009');
  await assert.rejects(service.update(ALEX, 'goal-009', { label: 'Autre' }), { code: 'GOAL_NOT_EDITABLE' });
  await assert.rejects(service.updateProgress(ALEX, 'goal-009', { currentValue: 3 }), { code: 'GOAL_NOT_EDITABLE' });
  for (const status of ['ACTIVE', 'SUSPENDED', 'CLOSED']) {
    await assert.rejects(service.changeStatus(ALEX, 'goal-009', { status }), { code: 'GOAL_TRANSITION_NOT_ALLOWED' });
  }
  assert.deepEqual(await repository.findByUser(ALEX.userId, 'goal-009'), before);
});

test('REC-S8 : cible 0, -5, vide et progression négative refusées, rien d\'enregistré', async () => {
  const { service } = setup();
  for (const targetValue of [0, -5, '', undefined]) {
    await assert.rejects(service.create(ALEX, { ...WALK, targetValue }), { code: 'VALIDATION_ERROR', status: 400 });
  }
  await assert.rejects(service.updateProgress(ALEX, 'goal-001', { currentValue: -1 }), { code: 'VALIDATION_ERROR' });
  const list = await service.list(ALEX);
  assert.equal(list.length, 3);
  assert.equal(list[0].currentValue, 6250);
});

test('clôturer renseigne la date de fin si elle est absente', async () => {
  const { service } = setup();
  const created = await service.create(ALEX, WALK);
  assert.equal((await service.changeStatus(ALEX, created.goalId, { status: 'CLOSED' })).endDate, '2026-12-04');
  // goal-001 a déjà une date de fin : elle est conservée.
  assert.equal((await service.changeStatus(ALEX, 'goal-001', { status: 'CLOSED' })).endDate, '2026-03-31');
});

test('état inconnu ou absent : 400', async () => {
  const { service } = setup();
  for (const input of [{ status: 'DELETED' }, {}, null]) {
    await assert.rejects(service.changeStatus(ALEX, 'goal-001', input), { code: 'VALIDATION_ERROR' });
  }
});

test('isolation : l\'objectif d\'un autre donne 404 et reste intact', async () => {
  const { service, repository } = setup();
  // goal-003 appartient à Samira.
  const before = await repository.findByUser(SAMIRA.userId, 'goal-003');
  await assert.rejects(service.get(ALEX, 'goal-003'), { code: 'GOAL_NOT_FOUND', status: 404 });
  await assert.rejects(service.update(ALEX, 'goal-003', { label: 'Piraté' }), { code: 'GOAL_NOT_FOUND' });
  await assert.rejects(service.updateProgress(ALEX, 'goal-003', { currentValue: 0 }), { code: 'GOAL_NOT_FOUND' });
  await assert.rejects(service.changeStatus(ALEX, 'goal-003', { status: 'CLOSED' }), { code: 'GOAL_NOT_FOUND' });
  assert.deepEqual(await repository.findByUser(SAMIRA.userId, 'goal-003'), before);
  assert.ok((await service.list(ALEX)).every((g) => g.goalId !== 'goal-003'));
});

test('changement d\'état concurrent : la seconde écriture est refusée', async () => {
  const repository = createInMemoryGoalRepository(DATA.goals);
  const service = createGoalService({ repository });
  // Simule une suspension faite entre la lecture et l'écriture.
  const racing = { ...repository, findByUser: async (u, id) => {
    const goal = await repository.findByUser(u, id);
    await repository.updateByUser(u, id, { status: 'SUSPENDED' }, 'ACTIVE');
    return goal;
  } };
  const raced = createGoalService({ repository: racing });
  await assert.rejects(raced.updateProgress(ALEX, 'goal-001', { currentValue: 7000 }), { code: 'GOAL_NOT_EDITABLE' });
  assert.equal((await service.get(ALEX, 'goal-001')).currentValue, 6250);
});

// ------------------------------------------------------------------ routes (auth de M1)

test('sans jeton, jeton invalide ou auth indisponible : aucun accès au service', async () => {
  const { routes, calls } = setup();
  for (const token of [undefined, 'inconnu']) {
    const res = await call(routes.list, token);
    assert.equal(res.status, 401);
    assert.equal((await res.json()).code, 'AUTH_INVALID_TOKEN');
  }
  const down = setup(downClient);
  assert.equal((await call(down.routes.create, 'jeton-alex', { method: 'POST', body: WALK })).status, 503);
  assert.equal(calls() + down.calls(), 0);
});

test('API : création 201, corps non JSON 400, objectif d\'un autre 404', async () => {
  const { routes } = setup();
  const created = await call(routes.create, 'jeton-alex', { method: 'POST', body: WALK });
  assert.equal(created.status, 201);
  const goal = await created.json();
  assert.equal(goal.status, 'ACTIVE');

  assert.equal((await call(routes.create, 'jeton-alex', { method: 'POST', body: '{pas du json' })).status, 400);

  const progress = await call(routes.progress, 'jeton-alex', { method: 'PATCH', id: goal.goalId, body: { currentValue: 10 } });
  assert.equal((await progress.json()).currentValue, 10);

  const other = await call(routes.get, 'jeton-alex', { id: 'goal-003' });
  assert.equal(other.status, 404);
  assert.deepEqual(await other.json(), { code: 'GOAL_NOT_FOUND', message: 'Objectif introuvable.' });
});

test('API : l\'userId fourni par le client est ignoré', async () => {
  const { routes, service } = setup();
  const res = await call(routes.create, 'jeton-alex', { method: 'POST', body: { ...WALK, userId: SAMIRA.userId } });
  const { goalId } = await res.json();
  assert.ok((await service.list(ALEX)).some((g) => g.goalId === goalId));
  assert.ok((await service.list(SAMIRA)).every((g) => g.goalId !== goalId));
});
