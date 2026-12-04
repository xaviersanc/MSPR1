import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveIdentity } from '../lib/admin/identity-core.js';
import { authErrors } from '../auth/errors.js';

const lea = { userId: 'adm-10001', email: 'lea@x.fr', displayName: 'Léa', role: 'FUNCTIONAL_ADMIN', accountStatus: 'ACTIVE' };
const client = { me: async (t) => { if (t !== 'bon') throw authErrors.invalidToken(); return lea; } };

test('ANO-01 : un cookie valide donne l\'identité validée par le service', async () => {
  assert.deepEqual(await resolveIdentity('bon', client), lea);
});

test('ANO-01 : cookie absent, vide ou invalide → null (fermé par défaut)', async () => {
  assert.equal(await resolveIdentity(null, client), null);
  assert.equal(await resolveIdentity('', client), null);
  assert.equal(await resolveIdentity('mauvais', client), null);
});

test('ANO-01 : service d\'auth indisponible ou en panne → null, jamais d\'exception', async () => {
  const down = { me: async () => { throw authErrors.unavailable(); } };
  const boom = { me: async () => { throw new Error('x'); } };
  assert.equal(await resolveIdentity('bon', down), null);
  assert.equal(await resolveIdentity('bon', boom), null);
});

test('le jeton ne vient que du paramètre : aucun jeton non texte n\'est accepté', async () => {
  assert.equal(await resolveIdentity({ token: 'bon' }, client), null);
});
