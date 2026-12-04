// Identité des pages admin (ANO-01 / KAN-7) : le jeton du cookie est validé par le service
// d'auth, et tout cas douteux renvoie null (espace fermé). Vrai service d'auth sur dépôt en
// mémoire, pour couvrir l'expiration et la falsification sans réseau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuthService } from '../../auth/service/authService.js';
import { memoryRepo, ALEX } from '../../tests/helpers.js';
import { authErrors } from '../../auth/errors.js';
import { resolveIdentity } from './identity-core.js';
import { checkAdmin } from '../domain/admin-challenges.mjs';

const LEA = { email: 'lea.bernard@demo.healthaicoach.fr', password: 'AdminDemo!' };
const THOMAS = { email: 'thomas.roy@demo.healthaicoach.fr', password: 'DemoPassword!' };

function setup(now) {
  const repo = memoryRepo();
  const service = createAuthService(repo, now ? { now } : undefined);
  return { repo, service, client: { me: (token) => service.me(token) } };
}

test('REC-11 : Léa (FUNCTIONAL_ADMIN) obtient son identité et passe checkAdmin', async () => {
  const { service, client } = setup();
  const { accessToken } = await service.login(LEA);
  const identity = await resolveIdentity(accessToken, client);
  assert.equal(identity.userId, 'adm-10001');
  assert.equal(identity.role, 'FUNCTIONAL_ADMIN');
  assert.equal(checkAdmin(identity), null);
});

test('REC-12 : un USER qui saisit l’URL admin est refusé (403), sans contenu admin', async () => {
  const { service, client } = setup();
  const { accessToken } = await service.login(ALEX);
  const identity = await resolveIdentity(accessToken, client);
  assert.equal(identity.role, 'USER');
  assert.equal(checkAdmin(identity).status, 403);
});

test('sans cookie (jeton absent, vide ou non texte) : null, 401 à l’écran', async () => {
  const { client } = setup();
  for (const token of [null, undefined, '', 42, {}]) {
    const identity = await resolveIdentity(token, client);
    assert.equal(identity, null);
    assert.equal(checkAdmin(identity).status, 401);
  }
});

test('jeton falsifié ou inconnu : null', async () => {
  const { service, client } = setup();
  const { accessToken } = await service.login(LEA);
  assert.equal(await resolveIdentity(accessToken + 'x', client), null);
  assert.equal(await resolveIdentity(accessToken.slice(0, -1), client), null);
  assert.equal(await resolveIdentity('jeton-invente', client), null);
});

test('jeton expiré : null', async () => {
  let t = new Date('2026-12-04T10:00:00Z');
  const { service, client } = setup(() => t);
  const { accessToken, expiresIn } = await service.login(LEA);
  assert.equal((await resolveIdentity(accessToken, client)).role, 'FUNCTIONAL_ADMIN');
  t = new Date(t.getTime() + (expiresIn + 1) * 1000);
  assert.equal(await resolveIdentity(accessToken, client), null);
});

test('compte DISABLED : refusé (403) par checkAdmin, même avec un jeton valide', async () => {
  const disabled = { me: async () => ({ userId: 'adm-x', email: 'x@y.fr', displayName: 'X', role: 'FUNCTIONAL_ADMIN', accountStatus: 'DISABLED' }) };
  const identity = await resolveIdentity('bon', disabled);
  assert.equal(checkAdmin(identity).status, 403);
});

test('service d’auth indisponible ou réponse inattendue : null, erreur journalisée sans jeton', async () => {
  const seen = [];
  const down = { me: async () => { throw authErrors.unavailable(); } };
  assert.equal(await resolveIdentity('secret-token', down, (e) => seen.push(e)), null);
  assert.equal(seen.length, 1);
  assert.ok(!JSON.stringify(seen[0].message ?? '').includes('secret-token'));
  const boom = { me: async () => { throw new Error('réseau'); } };
  assert.equal(await resolveIdentity('t', boom), null);
  const vide = { me: async () => undefined };
  assert.equal(await resolveIdentity('t', vide), null);
});

test('compte désactivé côté service (Thomas) : pas de session, donc jamais d’identité admin', async () => {
  const { service } = setup();
  await assert.rejects(service.login(THOMAS), (e) => e.status === 403);
});
