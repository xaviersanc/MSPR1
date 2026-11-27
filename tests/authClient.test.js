import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuthClient } from '../auth/authClient.js';

const reply = (status, body) => async () => ({ status, json: async () => body });
const client = (fetchImpl) => createAuthClient({ baseUrl: 'http://auth.test', fetchImpl, timeoutMs: 200 });
const OK = { userId: 'usr-1', email: 'a@b.fr', displayName: 'A', role: 'USER', accountStatus: 'ACTIVE' };
const rejects = (p, status, code) => assert.rejects(p, (e) => e.status === status && e.code === code);

test('login 200 valide', async () => {
  const r = await client(reply(200, { ...OK, accessToken: 't', tokenType: 'Bearer', expiresIn: 3600 })).login('a@b.fr', 'x');
  assert.equal(r.userId, 'usr-1');
});

test('codes attendus 400/401/403/503 relayés avec le bon code', async () => {
  await rejects(client(reply(400, { code: 'AUTH_BAD_REQUEST', message: 'x' })).login('a', 'b'), 400, 'AUTH_BAD_REQUEST');
  await rejects(client(reply(401, { code: 'AUTH_INVALID_CREDENTIALS', message: 'x' })).login('a', 'b'), 401, 'AUTH_INVALID_CREDENTIALS');
  await rejects(client(reply(403, { code: 'AUTH_ACCOUNT_DISABLED', message: 'x' })).login('a', 'b'), 403, 'AUTH_ACCOUNT_DISABLED');
  await rejects(client(reply(503, { code: 'AUTH_SERVICE_UNAVAILABLE', message: 'x' })).login('a', 'b'), 503, 'AUTH_SERVICE_UNAVAILABLE');
  await rejects(client(reply(401, { code: 'AUTH_INVALID_TOKEN', message: 'x' })).me('t'), 401, 'AUTH_INVALID_TOKEN');
});

test('le message du service n’est jamais relayé tel quel', async () => {
  const e = await client(reply(401, { code: 'AUTH_INVALID_CREDENTIALS', message: 'trace: at Foo.bar' })).login('a', 'b').catch((x) => x);
  assert.ok(!e.message.includes('trace'));
});

test('réponses invalides ou inattendues = 503 (HAC-TECH-001 §4.5)', async () => {
  const cases = [
    reply(200, {}),
    reply(200, { ...OK, role: 'ROOT', accessToken: 't', tokenType: 'Bearer', expiresIn: 3600 }),
    reply(200, { ...OK, accessToken: '', tokenType: 'Bearer', expiresIn: 3600 }),
    reply(200, { ...OK, accessToken: 't', tokenType: 'Basic', expiresIn: 3600 }),
    reply(200, null),
    reply(500, { code: 'X' }),
    reply(418, {}),
    reply(401, { code: 'AUTRE_CODE' }),
    async () => ({ status: 200, json: async () => { throw new SyntaxError('html'); } }),
    async () => { throw new TypeError('fetch failed'); },
    () => new Promise(() => {}), // ne répond jamais : timeout
  ];
  for (const f of cases) await rejects(client(f).login('a', 'b'), 503, 'AUTH_SERVICE_UNAVAILABLE');
});

test('/me : réponse valide, ou 503 si le contenu est invalide', async () => {
  assert.equal((await client(reply(200, OK)).me('t')).role, 'USER');
  await rejects(client(reply(200, { ...OK, userId: 5 })).me('t'), 503, 'AUTH_SERVICE_UNAVAILABLE');
});

test('URL du service absente = 503, pas de crash', async () => {
  await rejects(createAuthClient({ baseUrl: '', fetchImpl: reply(200, OK) }).me('t'), 503, 'AUTH_SERVICE_UNAVAILABLE');
});
