import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearedSessionCookie, readSessionCookie, sessionCookie } from '../lib/session-cookie.js';

test('cookie de session : httpOnly, SameSite=Lax, durée du jeton', () => {
  const c = sessionCookie('abc', 3600);
  assert.match(c, /^pulse_session=abc;/);
  assert.match(c, /HttpOnly/);
  assert.match(c, /SameSite=Lax/);
  assert.match(c, /Max-Age=3600/);
  assert.match(c, /Path=\//);
});

test('déconnexion : cookie vidé et expiré', () => {
  assert.match(clearedSessionCookie(), /^pulse_session=;.*Max-Age=0/);
});

test('lecture du cookie dans une requête', () => {
  const req = (cookie) => new Request('http://x', { headers: cookie ? { cookie } : {} });
  assert.equal(readSessionCookie(req('a=1; pulse_session=tok%2B1; b=2')), 'tok+1');
  assert.equal(readSessionCookie(req('a=1')), null);
  assert.equal(readSessionCookie(req()), null);
  assert.equal(readSessionCookie(req('pulse_session=%E0%A4%A')), null);
});
