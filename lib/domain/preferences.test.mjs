// Tests des préférences (F2) : règles RG-PREF, isolation entre utilisateurs et REC-06 au
// niveau API, avec un client auth simulé et un stockage en mémoire (sans Next.js ni Supabase).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePreferencesPatch, createPreferencesService, createInMemoryPreferencesRepository } from './preferences.mjs';
import { createPreferencesRoutes } from '../preferences/routes.js';
import { authErrors } from '../../auth/errors.js';

// Identités telles que renvoyées par /me (HAC-DATA-001), une par jeton.
const IDENTITIES = {
  'jeton-alex': { userId: 'usr-10027', email: 'alex.martin@demo.healthaicoach.fr', displayName: 'Alex Martin', role: 'USER', accountStatus: 'ACTIVE' },
  'jeton-samira': { userId: 'usr-10028', email: 'samira.benali@demo.healthaicoach.fr', displayName: 'Samira Benali', role: 'USER', accountStatus: 'ACTIVE' },
  'jeton-lea': { userId: 'adm-10001', email: 'lea.bernard@demo.healthaicoach.fr', displayName: 'Léa Bernard', role: 'FUNCTIONAL_ADMIN', accountStatus: 'ACTIVE' },
};
const fakeClient = { me: async (token) => IDENTITIES[token] ?? Promise.reject(authErrors.invalidToken()) };
const downClient = { me: async () => { throw authErrors.unavailable(); } };

// pref-001 (Alex) de HAC-DATA-001 ; Samira a ses propres préférences ; Léa n'en a pas.
const PREF_ALEX = { preferenceId: 'pref-001', themePrioritaire: 'ACTIVITE', notifications: true, frequenceRappel: 'QUOTIDIEN', momentPrefere: 'MATIN', participationDefis: true };
const PREF_SAMIRA = { preferenceId: 'pref-002', themePrioritaire: 'SOMMEIL', notifications: false, frequenceRappel: 'HEBDOMADAIRE', momentPrefere: 'SOIR', participationDefis: true };

function setup(client = fakeClient) {
  const repository = createInMemoryPreferencesRepository({ 'usr-10027': PREF_ALEX, 'usr-10028': PREF_SAMIRA });
  let serviceCalls = 0;
  const service = createPreferencesService({ repository });
  const routes = createPreferencesRoutes({ getService: () => { serviceCalls++; return service; }, getClient: () => client });
  return { routes, repository, calls: () => serviceCalls };
}

const req = (token, { method = 'GET', body } = {}) => new Request('http://pulse/api/preferences', {
  method,
  headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
  body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)),
});
const patch = (token, body) => req(token, { method: 'PATCH', body });

// ------------------------------------------------------------------ règles (module pur)

test('RG-PREF : chaque valeur autorisée est acceptée', () => {
  assert.deepEqual(validatePreferencesPatch({ themePrioritaire: 'NUTRITION', frequenceRappel: 'AUCUN', momentPrefere: 'MIDI', notifications: false, participationDefis: false }), {
    ok: true,
    changes: { themePrioritaire: 'NUTRITION', frequenceRappel: 'AUCUN', momentPrefere: 'MIDI', notifications: false, participationDefis: false },
  });
});

test('RG-PREF : toute autre valeur est refusée', () => {
  const refused = [
    { themePrioritaire: 'YOGA' }, { themePrioritaire: 'activite' }, { frequenceRappel: 'MENSUEL' },
    { momentPrefere: 'NUIT' }, { notifications: 'VRAI' }, { participationDefis: 1 }, { notifications: null },
  ];
  for (const input of refused) assert.equal(validatePreferencesPatch(input).ok, false, JSON.stringify(input));
});

test('un corps vide, absent ou sans champ modifiable est refusé', () => {
  for (const input of [null, undefined, [], 'texte', {}, { userId: 'usr-10028' }]) {
    assert.equal(validatePreferencesPatch(input).ok, false, JSON.stringify(input));
  }
});

test('les champs non modifiables sont ignorés (userId, preferenceId)', () => {
  assert.deepEqual(validatePreferencesPatch({ momentPrefere: 'SOIR', userId: 'usr-10028', preferenceId: 'pref-999' }), { ok: true, changes: { momentPrefere: 'SOIR' } });
});

// ------------------------------------------------------------------ accès (auth de M1)

test('sans jeton ou jeton invalide : 401, aucun accès au service', async () => {
  const { routes, calls } = setup();
  for (const r of [req(), req('inconnu'), patch(undefined, { momentPrefere: 'SOIR' })]) {
    const res = await (r.method === 'PATCH' ? routes.update(r) : routes.get(r));
    assert.equal(res.status, 401);
    assert.equal((await res.json()).code, 'AUTH_INVALID_TOKEN');
  }
  assert.equal(calls(), 0);
});

test('service d\'auth indisponible : 503, aucun accès au service', async () => {
  const { routes, calls } = setup(downClient);
  const res = await routes.get(req('jeton-alex'));
  assert.equal(res.status, 503);
  assert.equal((await res.json()).code, 'AUTH_SERVICE_UNAVAILABLE');
  assert.equal(calls(), 0);
});

// ------------------------------------------------------------------ lecture (US-PREF-01)

test('US-PREF-01 : Alex lit ses préférences (pref-001)', async () => {
  const { routes } = setup();
  const res = await routes.get(req('jeton-alex'));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), PREF_ALEX);
});

test('un compte sans préférences reçoit 404 PREFERENCES_NOT_FOUND', async () => {
  const { routes } = setup();
  const res = await routes.get(req('jeton-lea'));
  assert.equal(res.status, 404);
  assert.equal((await res.json()).code, 'PREFERENCES_NOT_FOUND');
});

// ------------------------------------------------------------------ modification (US-PREF-02)

test('REC-06 : Alex modifie pref-001, la valeur est conservée à la relecture', async () => {
  const { routes } = setup();
  const res = await routes.update(patch('jeton-alex', { momentPrefere: 'SOIR', notifications: false }));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ...PREF_ALEX, momentPrefere: 'SOIR', notifications: false });

  const reread = await (await routes.get(req('jeton-alex'))).json();
  assert.equal(reread.momentPrefere, 'SOIR');
  assert.equal(reread.notifications, false);
});

test('une valeur hors liste donne 400 VALIDATION_ERROR et ne modifie rien', async () => {
  const { routes } = setup();
  const res = await routes.update(patch('jeton-alex', { themePrioritaire: 'YOGA', momentPrefere: 'SOIR' }));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).code, 'VALIDATION_ERROR');
  assert.deepEqual(await (await routes.get(req('jeton-alex'))).json(), PREF_ALEX);
});

test('un corps non JSON donne 400 VALIDATION_ERROR', async () => {
  const { routes } = setup();
  const res = await routes.update(patch('jeton-alex', '{pas du json'));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).code, 'VALIDATION_ERROR');
});

test('isolation : un userId dans le corps ne permet pas de modifier les préférences d\'un autre', async () => {
  const { routes } = setup();
  const res = await routes.update(patch('jeton-alex', { userId: 'usr-10028', themePrioritaire: 'STRESS' }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).preferenceId, 'pref-001'); // c'est bien celles d'Alex qui changent
  assert.deepEqual(await (await routes.get(req('jeton-samira'))).json(), PREF_SAMIRA);
});

test('erreur de stockage : 500 générique, sans détail technique', async () => {
  const broken = { findByUser: async () => { throw new Error('connection refused at db.internal:5432'); } };
  const service = createPreferencesService({ repository: broken });
  const routes = createPreferencesRoutes({ getService: () => service, getClient: () => fakeClient });
  const res = await routes.get(req('jeton-alex'));
  assert.equal(res.status, 500);
  const body = await res.json();
  assert.equal(body.code, 'INTERNAL_ERROR');
  assert.doesNotMatch(JSON.stringify(body), /5432|connection/);
});
