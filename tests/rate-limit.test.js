import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLoginLimiter, loginKey } from '../lib/rate-limit.js';

test('bloque (429) après le maximum d\'échecs, puis relâche après la fenêtre', () => {
  let t = 0;
  const l = createLoginLimiter({ max: 3, windowMs: 1000, now: () => t });
  for (let i = 0; i < 3; i++) { l.check('k'); l.fail('k'); }
  assert.throws(() => l.check('k'), (e) => e.status === 429 && e.code === 'RATE_LIMITED');
  t = 1001;
  assert.doesNotThrow(() => l.check('k'));
});

test('une connexion réussie remet le compteur à zéro ; les clés sont indépendantes', () => {
  const l = createLoginLimiter({ max: 2 });
  l.fail('a'); l.fail('a'); l.success('a');
  assert.doesNotThrow(() => l.check('a'));
  l.fail('b'); l.fail('b');
  assert.throws(() => l.check('b'));
  assert.doesNotThrow(() => l.check('a'));
});

test('loginKey : IP + email normalisé', () => {
  const r = new Request('http://x', { headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' } });
  assert.equal(loginKey(r, ' Alex@X.fr '), '1.2.3.4|alex@x.fr');
});
