// Fin de session, tableau de bord bloc par bloc, validation d'objectif.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authFailure } from '../session/authFailure.js';
import { settleDashboard } from '../lib/dashboard.js';
import { validateGoal } from '../lib/goals.js';
import { ApiError } from '../api/errors.js';

test('compte désactivé pendant la session : « Compte désactivé », pas « Session expirée »', () => {
  assert.deepEqual(authFailure(new ApiError(403, 'AUTH_ACCOUNT_DISABLED'), true), { status: 'signedOut', reason: 'desactive' });
  assert.deepEqual(authFailure(new ApiError(401, 'AUTH_INVALID_TOKEN'), true), { status: 'signedOut', reason: 'session' });
  assert.deepEqual(authFailure(new ApiError(401, 'AUTH_INVALID_TOKEN'), false), { status: 'signedOut', reason: null });
  assert.equal(authFailure(new ApiError(403, 'FORBIDDEN'), true), null);
  assert.equal(authFailure(new ApiError(503, 'AUTH_SERVICE_UNAVAILABLE'), true), null);
});

test('tableau de bord : un bloc en erreur n’empêche pas les autres (Promise.allSettled)', async () => {
  const r = await settleDashboard({
    goals: Promise.resolve([1]),
    challenges: Promise.reject(new ApiError(500, 'INTERNAL_ERROR')),
    summary: Promise.resolve({ metrics: [] }),
    prefs: Promise.reject(new ApiError(404, 'PREFERENCES_NOT_FOUND')),
  });
  assert.deepEqual(r.goals, { ok: true, value: [1] });
  assert.deepEqual(r.challenges, { ok: false, value: null });
  assert.deepEqual(r.prefs, { ok: true, value: null });
  assert.equal(r.authError, null);
});

test('tableau de bord : une erreur de session est remontée', async () => {
  const r = await settleDashboard({ goals: Promise.reject(new ApiError(401, 'AUTH_INVALID_TOKEN')) });
  assert.equal(r.authError.status, 401);
});

test('validation d’objectif : saisie française et erreurs par champ', () => {
  assert.deepEqual(validateGoal({ label: ' Dormir ', category: 'SOMMEIL', targetValue: '7,5', unit: 'h/nuit' }),
    { errors: {}, value: { label: 'Dormir', category: 'SOMMEIL', targetValue: 7.5, unit: 'h/nuit' } });
  const { errors } = validateGoal({ label: '', category: 'X', targetValue: '0', unit: 'km' });
  assert.deepEqual(Object.keys(errors).sort(), ['category', 'label', 'targetValue', 'unit']);
});
