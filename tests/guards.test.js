import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withAuth } from '../lib/guards.js';
import { json } from '../lib/http.js';
import { log } from '../lib/logger.js';
import { authErrors } from '../auth/errors.js';

const ident = (role) => ({ userId: 'u', email: 'e@x.fr', displayName: 'U', role, accountStatus: 'ACTIVE' });
const fakeClient = (role) => ({ me: async (t) => { if (t !== 'bon') throw authErrors.invalidToken(); return ident(role); } });
const req = (auth) => new Request('http://x/api', { headers: auth ? { authorization: auth } : {} });

const adminRoute = (role) => withAuth(({ identity }) => json({ role: identity.role }), { roles: ['FUNCTIONAL_ADMIN'], getClient: () => fakeClient(role) });

test('REC-12 : un USER reçoit 403 sur une route admin', async () => {
  const res = await adminRoute('USER')(req('Bearer bon'));
  assert.equal(res.status, 403);
  assert.equal((await res.json()).code, 'FORBIDDEN');
});

test('un FUNCTIONAL_ADMIN passe', async () => {
  const res = await adminRoute('FUNCTIONAL_ADMIN')(req('Bearer bon'));
  assert.equal(res.status, 200);
});

test('sans jeton ou jeton invalide : 401, handler jamais exécuté', async () => {
  let called = false;
  const route = withAuth(() => { called = true; return json({}); }, { getClient: () => fakeClient('USER') });
  assert.equal((await route(req())).status, 401);
  assert.equal((await route(req('Basic abc'))).status, 401);
  assert.equal((await route(req('Bearer mauvais'))).status, 401);
  assert.equal(called, false);
});

test('erreur inattendue : 500 générique sans stack ni détail', async () => {
  const route = withAuth(() => { throw new Error('secret interne /etc/passwd'); }, { getClient: () => fakeClient('USER') });
  const res = await route(req('Bearer bon'));
  const text = await res.text();
  assert.equal(res.status, 500);
  assert.ok(!text.includes('secret') && !text.includes('passwd') && !text.includes(' at '));
});

test('journal : liste blanche, aucun mot de passe ni jeton', () => {
  const out = [];
  const orig = console.log;
  console.log = (l) => out.push(l);
  try {
    log('info', 'evt', { status: 401, password: 'DemoPassword!', accessToken: 'tok', email: 'a@b.fr', code: 'X' });
  } finally { console.log = orig; }
  assert.ok(!/DemoPassword|tok|a@b\.fr/.test(out[0]));
  assert.match(out[0], /"status":401/);
});
