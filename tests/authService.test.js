import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuthService } from '../auth/service/authService.js';
import { hashToken } from '../auth/service/tokens.js';
import { memoryRepo, ALEX } from './helpers.js';

const rejects = (p, status, code) =>
  assert.rejects(p, (e) => e.status === status && e.code === code);

test('200 : identité complète, jeton opaque, expiresIn 3600, aucun mot de passe', async () => {
  const repo = memoryRepo();
  const r = await createAuthService(repo).login(ALEX);
  assert.deepEqual(Object.keys(r).sort(), ['accessToken', 'accountStatus', 'displayName', 'email', 'expiresIn', 'role', 'tokenType', 'userId']);
  assert.equal(r.userId, 'usr-10027');
  assert.equal(r.tokenType, 'Bearer');
  assert.equal(r.expiresIn, 3600);
  assert.ok(!JSON.stringify(r).includes('DemoPassword'));
  assert.ok(!r.accessToken.includes('usr-10027'), 'le jeton ne doit pas contenir l’id');
  // seul le hachage est stocké
  assert.equal(repo.sessions[0].token_hash, hashToken(r.accessToken));
  assert.ok(!repo.sessions.some((s) => Object.values(s).includes(r.accessToken)));
});

test('400 : champ absent, chaîne vide, type invalide, corps absent', async () => {
  const s = createAuthService(memoryRepo());
  for (const body of [{}, { email: ALEX.email }, { password: 'x' }, { email: '', password: 'x' }, { email: ALEX.email, password: '' }, { email: 12, password: 'x' }, null]) {
    await rejects(s.login(body), 400, 'AUTH_BAD_REQUEST');
  }
});

test('401 : mauvais mot de passe et email inconnu donnent la même réponse', async () => {
  const s = createAuthService(memoryRepo());
  const a = await s.login({ email: ALEX.email, password: 'faux' }).catch((e) => e);
  const b = await s.login({ email: 'inconnu@demo.healthaicoach.fr', password: 'faux' }).catch((e) => e);
  assert.equal(a.status, 401);
  assert.equal(a.code, 'AUTH_INVALID_CREDENTIALS');
  assert.equal(a.code, b.code);
  assert.equal(a.message, b.message);
});

test('403 : compte DISABLED seulement si email ET mot de passe corrects', async () => {
  const s = createAuthService(memoryRepo());
  await rejects(s.login({ email: 'thomas.roy@demo.healthaicoach.fr', password: 'DemoPassword!' }), 403, 'AUTH_ACCOUNT_DISABLED');
  await rejects(s.login({ email: 'thomas.roy@demo.healthaicoach.fr', password: 'faux' }), 401, 'AUTH_INVALID_CREDENTIALS');
});

test('503 : interrupteur app_settings, base en panne', async () => {
  await rejects(createAuthService(memoryRepo({ unavailable: true })).login(ALEX), 503, 'AUTH_SERVICE_UNAVAILABLE');
  await rejects(createAuthService(memoryRepo({ failing: true })).login(ALEX), 503, 'AUTH_SERVICE_UNAVAILABLE');
  await rejects(createAuthService(memoryRepo({ unavailable: true })).me('x'), 503, 'AUTH_SERVICE_UNAVAILABLE');
});

test('503 réversible sans redéploiement', async () => {
  const repo = memoryRepo({ unavailable: true });
  const s = createAuthService(repo);
  await rejects(s.login(ALEX), 503, 'AUTH_SERVICE_UNAVAILABLE');
  repo.state.unavailable = false;
  assert.equal((await s.login(ALEX)).userId, 'usr-10027');
});

test('/me : 200 sans jeton dans la réponse', async () => {
  const s = createAuthService(memoryRepo());
  const { accessToken } = await s.login(ALEX);
  const me = await s.me(accessToken);
  assert.equal(me.email, ALEX.email);
  assert.equal(me.role, 'USER');
  assert.ok(!('accessToken' in me) && !('password_hash' in me));
});

test('/me : 401 AUTH_INVALID_TOKEN (absent, inconnu, expiré)', async () => {
  let t = new Date('2026-11-25T10:00:00Z');
  const s = createAuthService(memoryRepo(), { now: () => t });
  await rejects(s.me(undefined), 401, 'AUTH_INVALID_TOKEN');
  await rejects(s.me('jeton-inconnu'), 401, 'AUTH_INVALID_TOKEN');
  const { accessToken } = await s.login(ALEX);
  t = new Date('2026-11-25T11:00:01Z');
  await rejects(s.me(accessToken), 401, 'AUTH_INVALID_TOKEN');
});
