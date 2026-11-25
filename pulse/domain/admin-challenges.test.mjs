// Tests du service d'administration des défis (F6). Lancer : node --test "pulse/domain/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAdminChallengeService, createInMemoryChallengeRepository } from './admin-challenges.mjs';

// Identités telles que renvoyées par /me (HAC-DATA-001)
const lea = { userId: 'adm-10001', email: 'lea.bernard@demo.healthaicoach.fr', role: 'FUNCTIONAL_ADMIN', accountStatus: 'ACTIVE' };
const alex = { userId: 'usr-10027', email: 'alex.martin@demo.healthaicoach.fr', role: 'USER', accountStatus: 'ACTIVE' };

const row = (challengeId, title, category, startDate, endDate, targetValue, unit, status) => ({
  challengeId, title, category, description: `Description de ${title}`, startDate, endDate, targetValue, unit, status, createdBy: 'adm-10001',
});

// Défis de HAC-DATA-001. chl-001 porte en plus des données de participation, pour vérifier qu'elles ne sortent pas.
function seed() {
  return [
    { ...row('chl-001', '10 000 pas ensemble', 'ACTIVITE', '2026-02-01', '2026-02-28', 10000, 'pas/jour', 'OPEN'),
      participants: [{ userId: 'usr-10027', progressValue: 7800 }] },
    row('chl-002', 'Défi hydratation 7 jours', 'HYDRATATION', '2026-02-10', '2026-02-16', 1.8, 'L/jour', 'OPEN'),
    row('chl-003', 'Semaine sommeil régulier', 'SOMMEIL', '2026-03-02', '2026-03-08', 7, 'h/nuit', 'UPCOMING'),
    row('chl-004', 'Pause respiration', 'STRESS', '2026-01-12', '2026-01-18', 2, 'séances/jour', 'CLOSED'),
    row('chl-005', '5 fruits et légumes', 'NUTRITION', '2026-02-15', '2026-02-28', 5, 'portions/jour', 'OPEN'),
    row('chl-006', 'Bouger 30 minutes', 'ACTIVITE', '2026-03-15', '2026-03-21', 30, 'min/jour', 'UPCOMING'),
  ];
}

function setup() {
  const repository = createInMemoryChallengeRepository(seed());
  const errors = [];
  const service = createAdminChallengeService({ repository, onError: (e) => errors.push(e) });
  return { service, repository, errors };
}

const marcheDuMidi = {
  title: 'Marche du midi',
  category: 'ACTIVITE',
  description: 'Marcher 20 minutes à la pause de midi',
  startDate: '2026-12-01',
  endDate: '2026-12-07',
  targetValue: 20,
  unit: 'min/jour',
  status: 'OPEN',
};

test('REC-11 : Léa liste les 6 défis', async () => {
  const { service } = setup();
  const result = await service.listChallenges(lea);
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.map((c) => c.challengeId), ['chl-001', 'chl-002', 'chl-003', 'chl-004', 'chl-005', 'chl-006']);
});

test('RG-ADM-06 : aucune donnée de participation ne sort de l\'admin', async () => {
  const { service } = setup();
  const list = await service.listChallenges(lea);
  const one = await service.getChallenge(lea, 'chl-001');
  for (const challenge of [list.body[0], one.body]) {
    assert.equal('participants' in challenge, false);
    assert.equal(JSON.stringify(challenge).includes('usr-10027'), false);
  }
});

test('REC-12 : un USER est refusé sur toutes les actions admin (403), rien n\'est créé', async () => {
  const { service, repository } = setup();
  for (const result of [
    await service.listChallenges(alex),
    await service.getChallenge(alex, 'chl-001'),
    await service.createChallenge(alex, marcheDuMidi),
    await service.updateChallenge(alex, 'chl-006', { title: 'Piraté' }),
  ]) {
    assert.equal(result.status, 403);
    assert.equal(result.body.code, 'FORBIDDEN');
  }
  assert.equal((await repository.list()).length, 6);
  assert.equal((await repository.get('chl-006')).title, 'Bouger 30 minutes');
});

test('sans identité valide : 401', async () => {
  const { service } = setup();
  for (const identity of [null, undefined, {}, { role: 'FUNCTIONAL_ADMIN' }]) {
    const result = await service.listChallenges(identity);
    assert.equal(result.status, 401);
    assert.equal(result.body.code, 'AUTH_REQUIRED');
  }
});

test('un compte admin non ACTIVE est refusé', async () => {
  const { service } = setup();
  assert.equal((await service.listChallenges({ ...lea, accountStatus: 'DISABLED' })).status, 403);
});

test('REC-13 : Léa crée un défi, il est consultable ensuite et l\'auteur est Léa', async () => {
  const { service } = setup();
  const created = await service.createChallenge(lea, { ...marcheDuMidi, createdBy: 'usr-10027' });
  assert.equal(created.status, 201);
  assert.equal(created.body.challengeId, 'chl-007');
  assert.equal(created.body.createdBy, 'adm-10001');
  const read = await service.getChallenge(lea, 'chl-007');
  assert.equal(read.body.title, 'Marche du midi');
  assert.equal(read.body.editable, true);
});

test('REC-S9 : création invalide refusée (400) avec le détail par champ, rien n\'est créé', async () => {
  const { service, repository } = setup();
  const result = await service.createChallenge(lea, { ...marcheDuMidi, title: '', targetValue: 0, endDate: '2026-11-30' });
  assert.equal(result.status, 400);
  assert.equal(result.body.code, 'VALIDATION_ERROR');
  assert.deepEqual(result.body.details.map((d) => d.field).sort(), ['endDate', 'targetValue', 'title']);
  assert.equal((await repository.list()).length, 6);
});

test('REC-13 : Léa modifie la description de chl-006, visible à la consultation suivante', async () => {
  const { service } = setup();
  const result = await service.updateChallenge(lea, 'chl-006', { description: 'Nouvelle description' });
  assert.equal(result.status, 200);
  assert.equal((await service.getChallenge(lea, 'chl-006')).body.description, 'Nouvelle description');
});

test('modification invalide refusée, le défi reste inchangé', async () => {
  const { service } = setup();
  const result = await service.updateChallenge(lea, 'chl-006', { status: 'ARCHIVED' });
  assert.equal(result.status, 400);
  assert.equal((await service.getChallenge(lea, 'chl-006')).body.status, 'UPCOMING');
});

test('un défi CLOSED est consultable mais pas modifiable (409)', async () => {
  const { service } = setup();
  const read = await service.getChallenge(lea, 'chl-004');
  assert.equal(read.status, 200);
  assert.equal(read.body.editable, false);
  const result = await service.updateChallenge(lea, 'chl-004', { status: 'OPEN' });
  assert.equal(result.status, 409);
  assert.equal(result.body.code, 'CHALLENGE_CLOSED');
  assert.equal((await service.getChallenge(lea, 'chl-004')).body.status, 'CLOSED');
});

test('fermer un défi OPEN est permis', async () => {
  const { service } = setup();
  const result = await service.updateChallenge(lea, 'chl-005', { status: 'CLOSED' });
  assert.equal(result.status, 200);
  assert.equal(result.body.status, 'CLOSED');
});

test('défi inconnu : 404 en lecture et en modification', async () => {
  const { service } = setup();
  assert.equal((await service.getChallenge(lea, 'chl-999')).status, 404);
  assert.equal((await service.updateChallenge(lea, 'chl-999', { title: 'x' })).status, 404);
});

test('ACC-SEC-07 : une panne du stockage donne une 500 sans détail technique', async () => {
  const repository = { list: async () => { throw new Error('connect ECONNREFUSED 10.0.0.5:5432'); } };
  const errors = [];
  const service = createAdminChallengeService({ repository, onError: (e) => errors.push(e) });
  const result = await service.listChallenges(lea);
  assert.equal(result.status, 500);
  assert.deepEqual(Object.keys(result.body).sort(), ['code', 'message']);
  assert.equal(JSON.stringify(result.body).includes('ECONNREFUSED'), false);
  assert.equal(errors.length, 1);
});
