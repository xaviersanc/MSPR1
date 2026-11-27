// Tests des règles admin des défis (F6). Lancer : node --test "lib/domain/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHALLENGE_UNITS,
  validateChallenge,
  validateChallengeUpdate,
  toAdminChallengeView,
  isChallengeEditable,
  parseIsoDate,
  parseTarget,
} from './challenge-rules.mjs';

// chl-006 de HAC-DATA-001
const chl006 = {
  challengeId: 'chl-006',
  title: 'Bouger 30 minutes',
  category: 'ACTIVITE',
  description: "Cumuler au moins 30 minutes d'activité physique par jour",
  startDate: '2026-03-15',
  endDate: '2026-03-21',
  targetValue: 30,
  unit: 'min/jour',
  status: 'UPCOMING',
  createdBy: 'adm-10001',
};

// Défi créé dans REC-13
const nouveau = {
  title: 'Marche du midi',
  category: 'ACTIVITE',
  description: 'Marcher 20 minutes à la pause de midi',
  startDate: '2026-12-01',
  endDate: '2026-12-07',
  targetValue: 20,
  unit: 'min/jour',
  status: 'OPEN',
};

const fields = (result) => result.errors.map((e) => `${e.field}:${e.code}`).sort();

test('un défi complet et cohérent est accepté (REC-13)', () => {
  const result = validateChallenge(nouveau);
  assert.equal(result.ok, true);
  assert.deepEqual(result.value, nouveau);
});

test('les 6 défis de HAC-DATA-001 sont valides, y compris ceux aux dates passées', () => {
  const data = [
    ['10 000 pas ensemble', 'ACTIVITE', '2026-02-01', '2026-02-28', 10000, 'pas/jour', 'OPEN'],
    ['Défi hydratation 7 jours', 'HYDRATATION', '2026-02-10', '2026-02-16', 1.8, 'L/jour', 'OPEN'],
    ['Semaine sommeil régulier', 'SOMMEIL', '2026-03-02', '2026-03-08', 7, 'h/nuit', 'UPCOMING'],
    ['Pause respiration', 'STRESS', '2026-01-12', '2026-01-18', 2, 'séances/jour', 'CLOSED'],
    ['5 fruits et légumes', 'NUTRITION', '2026-02-15', '2026-02-28', 5, 'portions/jour', 'OPEN'],
    ['Bouger 30 minutes', 'ACTIVITE', '2026-03-15', '2026-03-21', 30, 'min/jour', 'UPCOMING'],
  ];
  for (const [title, category, startDate, endDate, targetValue, unit, status] of data) {
    const result = validateChallenge({ title, category, description: 'x', startDate, endDate, targetValue, unit, status });
    assert.equal(result.ok, true, title);
    assert.equal(result.value.status, status, 'le statut stocké est conservé, jamais recalculé');
  }
});

test('tous les champs obligatoires manquants sont signalés (RG-ADM-03)', () => {
  const result = validateChallenge({});
  assert.equal(result.ok, false);
  assert.deepEqual(fields(result), [
    'category:REQUIRED', 'description:REQUIRED', 'endDate:REQUIRED', 'startDate:REQUIRED',
    'status:REQUIRED', 'targetValue:REQUIRED', 'title:REQUIRED', 'unit:REQUIRED',
  ]);
});

test('une entrée non objet est refusée sans exception', () => {
  for (const input of [null, undefined, 'texte', 42]) {
    assert.equal(validateChallenge(input).ok, false);
  }
});

test('un titre fait seulement d\'espaces est considéré comme vide', () => {
  const result = validateChallenge({ ...nouveau, title: '   ' });
  assert.deepEqual(fields(result), ['title:REQUIRED']);
});

test('les textes sont nettoyés et bornés', () => {
  assert.equal(validateChallenge({ ...nouveau, title: '  Marche du midi  ' }).value.title, 'Marche du midi');
  assert.deepEqual(fields(validateChallenge({ ...nouveau, title: 'x'.repeat(121) })), ['title:TOO_LONG']);
  assert.deepEqual(fields(validateChallenge({ ...nouveau, title: 123 })), ['title:REQUIRED']);
});

test('unité hors de la table unit refusée avec un 400 sur le champ, pas laissée à la base', () => {
  assert.deepEqual(fields(validateChallenge({ ...nouveau, unit: 'km' })), ['unit:INVALID_UNIT']);
  assert.deepEqual(fields(validateChallenge({ ...nouveau, unit: 'litres' })), ['unit:INVALID_UNIT']);
  assert.deepEqual(fields(validateChallenge({ ...nouveau, unit: 42 })), ['unit:INVALID_UNIT']);
  assert.equal(validateChallenge({ ...nouveau, unit: '  L/jour ' }).value.unit, 'L/jour');
  for (const unit of CHALLENGE_UNITS) assert.equal(validateChallenge({ ...nouveau, unit }).ok, true, unit);
});

test('cible nulle, négative ou non numérique refusée (REC-S9)', () => {
  assert.deepEqual(fields(validateChallenge({ ...nouveau, targetValue: 0 })), ['targetValue:NOT_POSITIVE']);
  assert.deepEqual(fields(validateChallenge({ ...nouveau, targetValue: -5 })), ['targetValue:NOT_POSITIVE']);
  assert.deepEqual(fields(validateChallenge({ ...nouveau, targetValue: 'beaucoup' })), ['targetValue:INVALID_NUMBER']);
  assert.deepEqual(fields(validateChallenge({ ...nouveau, targetValue: Infinity })), ['targetValue:INVALID_NUMBER']);
});

test('cible décimale saisie avec une virgule acceptée (format HAC-DATA-001)', () => {
  assert.equal(validateChallenge({ ...nouveau, targetValue: '1,8' }).value.targetValue, 1.8);
});

test('date de fin avant la date de début refusée, même jour accepté', () => {
  assert.deepEqual(
    fields(validateChallenge({ ...nouveau, startDate: '2026-12-07', endDate: '2026-12-01' })),
    ['endDate:END_BEFORE_START'],
  );
  assert.equal(validateChallenge({ ...nouveau, startDate: '2026-12-01', endDate: '2026-12-01' }).ok, true);
});

test('dates invalides refusées', () => {
  assert.deepEqual(fields(validateChallenge({ ...nouveau, startDate: '2026-02-30' })), ['startDate:INVALID_DATE']);
  assert.deepEqual(fields(validateChallenge({ ...nouveau, endDate: '07/12/2026' })), ['endDate:INVALID_DATE']);
});

test('une date ISO avec heure est ramenée au jour', () => {
  assert.equal(validateChallenge({ ...nouveau, startDate: '2026-12-01T00:00:00Z' }).value.startDate, '2026-12-01');
});

test('statut ou catégorie hors liste refusés', () => {
  assert.deepEqual(fields(validateChallenge({ ...nouveau, status: 'ARCHIVED' })), ['status:INVALID_STATUS']);
  assert.deepEqual(fields(validateChallenge({ ...nouveau, status: 'open' })), ['status:INVALID_STATUS']);
  assert.deepEqual(fields(validateChallenge({ ...nouveau, category: 'YOGA' })), ['category:INVALID_CATEGORY']);
});

test('les champs non éditables envoyés par le client sont ignorés', () => {
  const result = validateChallenge({ ...nouveau, challengeId: 'chl-001', createdBy: 'usr-10027', role: 'FUNCTIONAL_ADMIN' });
  assert.equal(result.ok, true);
  assert.equal('challengeId' in result.value, false);
  assert.equal('createdBy' in result.value, false);
  assert.equal('role' in result.value, false);
});

test('modification partielle : seul le champ envoyé change (REC-13 sur chl-006)', () => {
  const result = validateChallengeUpdate(chl006, { description: 'Nouvelle description' });
  assert.equal(result.ok, true);
  assert.equal(result.value.description, 'Nouvelle description');
  assert.equal(result.value.title, chl006.title);
  assert.equal(result.value.status, 'UPCOMING');
});

test('modification : vider un champ obligatoire est refusé', () => {
  assert.deepEqual(fields(validateChallengeUpdate(chl006, { title: '' })), ['title:REQUIRED']);
});

test('modification : changer le statut, y compris vers CLOSED, est permis', () => {
  assert.equal(validateChallengeUpdate(chl006, { status: 'OPEN' }).value.status, 'OPEN');
  assert.equal(validateChallengeUpdate(chl006, { status: 'CLOSED' }).value.status, 'CLOSED');
});

test('modification : l\'identifiant et l\'auteur ne peuvent pas être changés', () => {
  const result = validateChallengeUpdate(chl006, { challengeId: 'chl-999', createdBy: 'usr-10027' });
  assert.equal(result.ok, true);
  assert.equal('challengeId' in result.value, false);
  assert.equal('createdBy' in result.value, false);
});

test('un défi CLOSED n\'est plus modifiable, OPEN et UPCOMING le sont (HAC-UX-001 p. 10)', () => {
  assert.equal(isChallengeEditable({ ...chl006, status: 'CLOSED' }), false);
  assert.equal(isChallengeEditable({ ...chl006, status: 'OPEN' }), true);
  assert.equal(isChallengeEditable(chl006), true);
  assert.equal(isChallengeEditable(null), false);
});

test('la vue admin ne contient que les champs du défi (RG-ADM-06)', () => {
  const view = toAdminChallengeView({
    ...chl006,
    participants: [{ userId: 'usr-10027', progressValue: 7800 }],
    participantEmails: ['alex.martin@demo.healthaicoach.fr'],
  });
  assert.deepEqual(Object.keys(view).sort(), Object.keys(chl006).sort());
});

test('utilitaires de parsing', () => {
  assert.equal(parseIsoDate('2026-02-29'), null);
  assert.equal(parseIsoDate('2028-02-29'), '2028-02-29');
  assert.equal(parseIsoDate(20260101), null);
  assert.equal(parseTarget('7.5'), 7.5);
  assert.equal(parseTarget('7,5'), 7.5);
  assert.equal(parseTarget('1e3'), null);
  assert.equal(parseTarget(''), null);
});

test('une unité hors de la table unit est refusée (400 et non 500 en base)', () => {
  const result = validateChallenge({ ...nouveau, unit: 'kilomètres' });
  assert.equal(result.ok, false);
  assert.deepEqual(result.errors.map((e) => `${e.field}:${e.code}`), ['unit:INVALID_UNIT']);
});
