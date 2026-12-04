// Client API de l'application : cookie de session, codes d'erreur, routes F2 à F5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApi } from '../api/client.js';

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

test('routes F2 à F5 de M2 : méthodes et adresses (identifiant encodé, aucun userId envoyé)', async () => {
  const { calls, fetchImpl } = recorder(() => reply(200, {}));
  const api = createApi({ fetchImpl });
  await api.preferences.update({ themePrioritaire: 'SOMMEIL' });
  await api.goals.list();
  await api.goals.create({ label: 'x' });
  await api.goals.update('goal-1', { label: 'y' });
  await api.goals.updateProgress('goal/1', 3);
  await api.goals.suspend('goal-1');
  await api.goals.close('goal-1');
  await api.challenges.list();
  await api.challenges.join('chl-001');
  await api.challenges.leave('chl-001');
  await api.progress.summary();
  assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), [
    'PATCH /api/preferences', 'GET /api/goals', 'POST /api/goals', 'PATCH /api/goals/goal-1',
    'PATCH /api/goals/goal%2F1/progress', 'PATCH /api/goals/goal-1/status', 'PATCH /api/goals/goal-1/status',
    'GET /api/challenges', 'POST /api/challenges/chl-001/join', 'POST /api/challenges/chl-001/leave', 'GET /api/progress',
  ]);
  assert.equal(calls[4].body, JSON.stringify({ currentValue: 3 }));
  assert.equal(calls[5].body, JSON.stringify({ status: 'SUSPENDED' }));
  assert.equal(calls[6].body, JSON.stringify({ status: 'CLOSED' }));
  assert.ok(calls.every((c) => c.credentials === 'include' && !/usr-/.test(`${c.url}${c.body ?? ''}`)));
});

test('refus métier : le code du serveur remonte tel quel, jamais son message', async () => {
  for (const [status, code] of [[400, 'VALIDATION_ERROR'], [404, 'GOAL_NOT_FOUND'], [409, 'ALREADY_JOINED'], [409, 'CHALLENGE_CLOSED'], [401, 'AUTH_INVALID_TOKEN']]) {
    const api = createApi({ fetchImpl: recorder(() => reply(status, { code, message: 'texte serveur' })).fetchImpl });
    await assert.rejects(api.challenges.join('chl-004'), (err) => err.status === status && err.code === code && err.message === 'Erreur');
  }
});
