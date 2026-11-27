// Règles de gestion des défis côté administration (F6).
// Sources : HAC-PROD-001 RG-CHAL-01, RG-ADM-03, RG-ADM-06 ; HAC-ACC-001 ACC-ADM-05 ;
// hypothèse H5 de docs/01-prise-en-charge.md (statut choisi par l'admin, jamais recalculé depuis les dates).
// Module pur, sans dépendance : utilisable depuis une route API ou un formulaire.

export const CHALLENGE_STATUSES = Object.freeze(['OPEN', 'UPCOMING', 'CLOSED']);
export const CHALLENGE_CATEGORIES = Object.freeze(['ACTIVITE', 'SOMMEIL', 'HYDRATATION', 'STRESS', 'NUTRITION']);
// Mêmes valeurs que la table `unit` de db/schema.sql (clé étrangère de challenges.unit) : une unité
// hors liste doit être refusée ici (400 sur le champ), pas par la base (500 générique).
export const CHALLENGE_UNITS = Object.freeze([
  'pas/jour', 'min/jour', 'min/semaine', 'h/nuit', 'L/jour',
  'séances/jour', 'séances/semaine', 'jours/semaine', 'portions/jour',
]);

export const LIMITS = Object.freeze({ title: 120, description: 1000 });

// Champs qu'un administrateur peut saisir. Le reste (challengeId, createdBy…) est fixé par le serveur.
const EDITABLE_FIELDS = ['title', 'category', 'description', 'startDate', 'endDate', 'targetValue', 'unit', 'status'];

// Champs renvoyés par l'API admin : un défi, jamais de participant ni de progression individuelle (RG-ADM-06).
const PUBLIC_FIELDS = ['challengeId', ...EDITABLE_FIELDS, 'createdBy'];

const MESSAGES = {
  REQUIRED: 'Ce champ est obligatoire.',
  TOO_LONG: (max) => `${max} caractères au maximum.`,
  INVALID_CATEGORY: `Catégorie attendue : ${CHALLENGE_CATEGORIES.join(', ')}.`,
  INVALID_UNIT: `Unité attendue : ${CHALLENGE_UNITS.join(', ')}.`,
  INVALID_STATUS: `Statut attendu : ${CHALLENGE_STATUSES.join(', ')}.`,
  INVALID_DATE: 'Date attendue au format AAAA-MM-JJ.',
  END_BEFORE_START: 'La date de fin doit être postérieure ou égale à la date de début.',
  INVALID_NUMBER: 'Un nombre est attendu.',
  NOT_POSITIVE: 'La cible doit être strictement positive.',
};

function error(field, code, message) {
  return { field, code, message };
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : value;
}

function checkText(field, value, max, errors) {
  if (value === undefined || value === null || value === '') {
    errors.push(error(field, 'REQUIRED', MESSAGES.REQUIRED));
  } else if (typeof value !== 'string') {
    errors.push(error(field, 'REQUIRED', MESSAGES.REQUIRED));
  } else if (value.length > max) {
    errors.push(error(field, 'TOO_LONG', MESSAGES.TOO_LONG(max)));
  }
}

function checkEnum(field, value, allowed, code, message, errors) {
  if (value === undefined || value === null || value === '') {
    errors.push(error(field, 'REQUIRED', MESSAGES.REQUIRED));
  } else if (!allowed.includes(value)) {
    errors.push(error(field, code, message));
  }
}

// AAAA-MM-JJ, date réelle (refuse 2026-02-30). Retourne la chaîne normalisée ou null.
export function parseIsoDate(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

// Accepte un nombre ou une chaîne « 7,5 » / « 7.5 » (saisie de formulaire). Retourne un nombre ou null.
export function parseTarget(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const text = value.trim().replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
  return Number(text);
}

// Valide un défi complet. Retourne { ok: true, value } ou { ok: false, errors: [{ field, code, message }] }.
// `value` ne contient que les champs éditables, nettoyés et typés.
export function validateChallenge(input) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = [];

  const title = cleanText(source.title);
  const description = cleanText(source.description);
  const unit = cleanText(source.unit);
  const category = cleanText(source.category);
  const status = cleanText(source.status);

  checkText('title', title, LIMITS.title, errors);
  checkEnum('category', category, CHALLENGE_CATEGORIES, 'INVALID_CATEGORY', MESSAGES.INVALID_CATEGORY, errors);
  checkText('description', description, LIMITS.description, errors);
  checkEnum('unit', unit, CHALLENGE_UNITS, 'INVALID_UNIT', MESSAGES.INVALID_UNIT, errors);
  checkEnum('status', status, CHALLENGE_STATUSES, 'INVALID_STATUS', MESSAGES.INVALID_STATUS, errors);

  const startDate = parseIsoDate(source.startDate);
  const endDate = parseIsoDate(source.endDate);
  for (const [field, raw, parsed] of [['startDate', source.startDate, startDate], ['endDate', source.endDate, endDate]]) {
    if (raw === undefined || raw === null || raw === '') errors.push(error(field, 'REQUIRED', MESSAGES.REQUIRED));
    else if (parsed === null) errors.push(error(field, 'INVALID_DATE', MESSAGES.INVALID_DATE));
  }
  if (startDate && endDate && endDate < startDate) {
    errors.push(error('endDate', 'END_BEFORE_START', MESSAGES.END_BEFORE_START));
  }

  let targetValue = null;
  if (source.targetValue === undefined || source.targetValue === null || source.targetValue === '') {
    errors.push(error('targetValue', 'REQUIRED', MESSAGES.REQUIRED));
  } else {
    targetValue = parseTarget(source.targetValue);
    if (targetValue === null) errors.push(error('targetValue', 'INVALID_NUMBER', MESSAGES.INVALID_NUMBER));
    else if (targetValue <= 0) errors.push(error('targetValue', 'NOT_POSITIVE', MESSAGES.NOT_POSITIVE));
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { title, category, description, startDate, endDate, targetValue, unit, status },
  };
}

// Un défi CLOSED est en lecture seule dans l'administration : HAC-UX-001 p. 10 ne propose
// que « Consulter » sur la ligne CLOSED, « Modifier » sur OPEN et UPCOMING.
export function isChallengeEditable(challenge) {
  return Boolean(challenge) && challenge.status !== 'CLOSED';
}

// Modification : on part du défi existant, on applique uniquement les champs éditables reçus,
// puis on revalide l'ensemble (un champ vidé redevient une erreur).
export function validateChallengeUpdate(existing, patch) {
  const merged = {};
  for (const field of EDITABLE_FIELDS) merged[field] = existing?.[field];
  if (patch && typeof patch === 'object') {
    for (const field of EDITABLE_FIELDS) {
      if (Object.hasOwn(patch, field)) merged[field] = patch[field];
    }
  }
  return validateChallenge(merged);
}

// Vue renvoyée par l'API admin : liste blanche de champs (RG-ADM-06).
export function toAdminChallengeView(challenge) {
  const view = {};
  for (const field of PUBLIC_FIELDS) {
    if (challenge && challenge[field] !== undefined) view[field] = challenge[field];
  }
  return view;
}
