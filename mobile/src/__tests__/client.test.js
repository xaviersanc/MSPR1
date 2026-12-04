// Client API de l'application : cookie de session, codes d'erreur, routes F2 à F5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApi } from '../api/client.js';
import { setDemoLatency } from '../api/demoBackend.js';

setDemoLatency(0);

const ALEX = { userId: 'usr-10027', email: 'alex.martin@demo.healthaicoach.fr', displayName: 'Alex Martin', role: 'USER', accountStatus: 'ACTIVE' };
const reply = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });

function recorder(responses) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, ...init });
    const r = typeof responses === 'function' ? responses(url, init) : responses.shift();
    if (r instanceof Error) throw r;
    return r;
  };
  return { calls, fetchImpl };
}

test('connexion : POST /api/session avec le cookie (credentials include), identité contrôlée', async () => {
  const { calls, fetchImpl } = recorder([reply(200, ALEX)]);
  const api = createApi({ baseUrl: 'http://pulse.test/', fetchImpl });
  const identity = await api.session.login('alex.martin@demo.healthaicoach.fr', 'x');
  assert.deepEqual(identity, { userId: 'usr-10027', displayName: 'Alex Martin', role: 'USER', accountStatus: 'ACTIVE' });
  assert.equal(calls[0].url, 'http://pulse.test/api/session');
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].credentials, 'include');
  assert.equal(calls[0].headers.Authorization, undefined, 'aucun jeton manipulé par l’app');
});

test('connexion : 401, 403 et 503 gardent leur code distinct (RG-AUTH-06)', async () => {
  for (const [status, code] of [[401, 'AUTH_INVALID_CREDENTIALS'], [403, 'AUTH_ACCOUNT_DISABLED'], [503, 'AUTH_SERVICE_UNAVAILABLE']]) {
    const api = createApi({ fetchImpl: recorder([reply(status, { code, message: 'texte serveur' })]).fetchImpl });
    await assert.rejects(api.session.login('a@b.fr', 'x'), (err) => err.status === status && err.code === code && err.message === 'Erreur');
  }
});

test('réseau coupé ou réponse inattendue : erreurs maîtrisées', async () => {
  const offline = createApi({ fetchImpl: recorder([new Error('ECONNREFUSED')]).fetchImpl });
  await assert.rejects(offline.session.current(), (err) => err.code === 'NETWORK_ERROR');
  const weird = createApi({ fetchImpl: recorder([reply(200, { userId: 'x', role: 'ROOT' })]).fetchImpl });
  await assert.rejects(weird.session.current(), (err) => err.status === 503);
  const noJson = createApi({ fetchImpl: recorder([{ status: 500, ok: false, json: async () => { throw new Error('html'); } }]).fetchImpl });
  await assert.rejects(noJson.session.current(), (err) => err.code === 'HTTP_500');
});

test('déconnexion : DELETE /api/session, sans erreur même hors ligne', async () => {
  const { calls, fetchImpl } = recorder([reply(204)]);
  await createApi({ fetchImpl }).session.logout();
  assert.equal(calls[0].method, 'DELETE');
  await createApi({ fetchImpl: recorder([new Error('offline')]).fetchImpl }).session.logout();
});

test('mode api : routes F2 à F5 du contrat proposé', async () => {
  const { calls, fetchImpl } = recorder(() => reply(200, {}));
  const api = createApi({ fetchImpl, dataSource: 'api' });
  assert.equal(api.usingDemoData, false);
  await api.preferences.update({ themePrioritaire: 'SOMMEIL' });
  await api.goals.create({ label: 'x' });
  await api.goals.updateProgress('goal/1', 3);
  await api.goals.close('goal-1');
  await api.challenges.join('chl-001');
  await api.challenges.leave('chl-001');
  await api.progress.summary();
  assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), [
    'PATCH /api/preferences', 'POST /api/goals', 'PUT /api/goals/goal%2F1/progress', 'PUT /api/goals/goal-1/status',
    'POST /api/challenges/chl-001/participation', 'DELETE /api/challenges/chl-001/participation', 'GET /api/progress',
  ]);
  assert.equal(calls[3].body, JSON.stringify({ status: 'CLOSED' }));
});

test('branchement route par route : seules les fonctions livrées passent par le serveur', async () => {
  const { calls, fetchImpl } = recorder((url) => reply(200, url.endsWith('/api/session') ? ALEX : { preferenceId: 'pref-001' }));
  const api = createApi({ fetchImpl, liveFeatures: ['preferences'] });
  assert.equal(api.usingDemoData, true, 'le bandeau « démo » reste tant que tout n’est pas branché');
  await api.preferences.update({ momentPrefere: 'SOIR' });
  await api.goals.list();
  assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), [
    'PATCH /api/preferences', // vraie route de M2
    'GET /api/session', // objectifs : encore simulés, identité redemandée au serveur
  ]);
  const all = createApi({ fetchImpl, liveFeatures: ['preferences', 'goals', 'challenges', 'progress'] });
  assert.equal(all.usingDemoData, false);
});

test('mode demo : l’identité vient du serveur à chaque appel ; un 401 remonte tel quel', async () => {
  const { calls, fetchImpl } = recorder(() => reply(200, ALEX));
  const api = createApi({ fetchImpl });
  assert.equal(api.usingDemoData, true);
  const goals = await api.goals.list();
  assert.ok(goals.length > 0);
  assert.equal(calls.at(-1).url, '/api/session');

  const expired = createApi({ fetchImpl: recorder(() => reply(401, { code: 'AUTH_INVALID_TOKEN' })).fetchImpl });
  await assert.rejects(expired.goals.list(), (err) => err.status === 401);
});
