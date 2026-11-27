// Tests des routes API admin (F6) branchées sur l'auth de M1 : REC-11 à 13 au niveau API,
// avec un client auth simulé et un stockage en mémoire (sans Next.js ni Supabase).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAdminChallengeRoutes } from './routes.js';
import { createAdminChallengeService, createInMemoryChallengeRepository } from '../domain/admin-challenges.mjs';
import { authErrors } from '../../auth/errors.js';

// Identités telles que renvoyées par /me (HAC-DATA-001), une par jeton.
const IDENTITIES = {
  'jeton-lea': { userId: 'adm-10001', email: 'lea.bernard@demo.healthaicoach.fr', displayName: 'Léa Bernard', role: 'FUNCTIONAL_ADMIN', accountStatus: 'ACTIVE' },
  'jeton-alex': { userId: 'usr-10027', email: 'alex.martin@demo.healthaicoach.fr', displayName: 'Alex Martin', role: 'USER', accountStatus: 'ACTIVE' },
};
const fakeClient = { me: async (token) => IDENTITIES[token] ?? Promise.reject(authErrors.invalidToken()) };
const downClient = { me: async () => { throw authErrors.unavailable(); } };

const row = (challengeId, title, status) => ({
  challengeId, title, category: 'ACTIVITE', description: `Description de ${title}`,
  startDate: '2026-02-01', endDate: '2026-02-28', targetValue: 10, unit: 'min/jour', status, createdBy: 'adm-10001',
});

const marcheDuMidi = {
  title: 'Marche du midi', category: 'ACTIVITE', description: 'Marcher 20 minutes à la pause de midi',
  startDate: '2026-12-01', endDate: '2026-12-07', targetValue: 20, unit: 'min/jour', status: 'OPEN',
};

function setup(client = fakeClient) {
  const repository = createInMemoryChallengeRepository([row('chl-001', '10 000 pas ensemble', 'OPEN'), row('chl-004', 'Pause respiration', 'CLOSED')]);
  let serviceCalls = 0;
  const service = createAdminChallengeService({ repository });
  const getService = () => { serviceCalls++; return service; };
  const routes = createAdminChallengeRoutes({ getService, getClient: () => client });
  return { routes, repository, calls: () => serviceCalls };
}

const req = (token, { method = 'GET', body } = {}) => new Request('http://pulse/api/admin/challenges', {
  method,
  headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
  body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)),
});
const ctx = (id) => ({ params: Promise.resolve({ id }) });

test('sans jeton ou jeton invalide : 401, aucun accès au service', async () => {
  const { routes, calls } = setup();
  for (const r of [req(), req('inconnu')]) {
    const res = await routes.list(r);
    assert.equal(res.status, 401);
    assert.equal((await res.json()).code, 'AUTH_INVALID_TOKEN');
  }
  assert.equal(calls(), 0);
});

test('REC-12 : un USER reçoit 403 sur chaque route admin, sans accès au service', async () => {
  const { routes, calls } = setup();
  const answers = [
    await routes.list(req('jeton-alex')),
    await routes.create(req('jeton-alex', { method: 'POST', body: marcheDuMidi })),
    await routes.get(req('jeton-alex'), ctx('chl-001')),
    await routes.update(req('jeton-alex', { method: 'PATCH', body: { title: 'Piraté' } }), ctx('chl-001')),
  ];
  for (const res of answers) {
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, 'FORBIDDEN');
  }
  assert.equal(calls(), 0);
});

test("service d'auth indisponible : 503, aucun accès au service admin", async () => {
  const { routes, calls } = setup(downClient);
  const res = await routes.list(req('jeton-lea'));
  assert.equal(res.status, 503);
  assert.equal((await res.json()).code, 'AUTH_SERVICE_UNAVAILABLE');
  assert.equal(calls(), 0);
});

test('REC-11 : Léa liste et consulte les défis', async () => {
  const { routes } = setup();
  const list = await routes.list(req('jeton-lea'));
  assert.equal(list.status, 200);
  assert.deepEqual((await list.json()).map((c) => c.challengeId), ['chl-001', 'chl-004']);

  const closed = await routes.get(req('jeton-lea'), ctx('chl-004'));
  assert.equal(closed.status, 200);
  assert.equal((await closed.json()).editable, false);

  assert.equal((await routes.get(req('jeton-lea'), ctx('chl-999'))).status, 404);
});

test("REC-13 : Léa crée un défi ; l'auteur vient du jeton, pas du corps", async () => {
  const { routes, repository } = setup();
  const res = await routes.create(req('jeton-lea', { method: 'POST', body: { ...marcheDuMidi, createdBy: 'usr-10027', userId: 'usr-10027' } }));
  assert.equal(res.status, 201);
  const { challengeId } = await res.json();
  assert.equal((await repository.get(challengeId)).createdBy, 'adm-10001');
});

test('REC-13 : corps invalide ou non JSON → 400 avec le détail des champs', async () => {
  const { routes } = setup();
  for (const body of [{ ...marcheDuMidi, targetValue: 0 }, 'pas du json']) {
    const res = await routes.create(req('jeton-lea', { method: 'POST', body }));
    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.code, 'VALIDATION_ERROR');
    assert.ok(json.details);
  }
});

test('REC-13 : Léa modifie un défi OPEN ; un défi CLOSED renvoie 409', async () => {
  const { routes, repository } = setup();
  const res = await routes.update(req('jeton-lea', { method: 'PATCH', body: { title: '12 000 pas ensemble' } }), ctx('chl-001'));
  assert.equal(res.status, 200);
  assert.equal((await repository.get('chl-001')).title, '12 000 pas ensemble');

  const closed = await routes.update(req('jeton-lea', { method: 'PATCH', body: { title: 'Rouvert' } }), ctx('chl-004'));
  assert.equal(closed.status, 409);
  assert.equal((await closed.json()).code, 'CHALLENGE_CLOSED');
  assert.equal((await repository.get('chl-004')).title, 'Pause respiration');
});

test('les réponses ne sont jamais mises en cache', async () => {
  const { routes } = setup();
  assert.equal((await routes.list(req('jeton-lea'))).headers.get('cache-control'), 'no-store');
});
