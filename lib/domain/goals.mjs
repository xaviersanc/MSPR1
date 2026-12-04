// Règles de gestion des objectifs personnels (F3, US-GOAL-01 à 04).
// Sources : HAC-PROD-001 §6 (RG-GOAL), HAC-ACC-001 ACC-GOAL-01 à 09, REC-07, REC-S8.
// Module pur, sans Next.js ni Supabase : le stockage est injecté (Supabase en production,
// mémoire dans les tests).
//
// Cycle de vie : ACTIVE → SUSPENDED → CLOSED (ACTIVE → CLOSED aussi).
// - ACTIVE    : modifiable, progression modifiable, suspendable, clôturable.
// - SUSPENDED : consultable et clôturable. Pas de réactivation en V1 (docs/decisions.md).
// - CLOSED    : consultable, plus rien n'est modifiable.
import { HttpError } from '../errors.js';
import { CHALLENGE_CATEGORIES as CATEGORIES, CHALLENGE_UNITS as UNITS } from './challenge-rules.mjs';

export { CATEGORIES, UNITS };
export const GOAL_STATUSES = Object.freeze(['ACTIVE', 'SUSPENDED', 'CLOSED']);
export const LABEL_MAX = 200; // goals.label varchar(200)
const VALUE_MAX = 99_999_999.99; // decimal(10,2)

// Transitions autorisées : état cible → états de départ possibles.
const ALLOWED_FROM = Object.freeze({
  SUSPENDED: ['ACTIVE'],
  CLOSED: ['ACTIVE', 'SUSPENDED'],
});

const isText = (v) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= LABEL_MAX;
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v) && v <= VALUE_MAX;

// Règle de chaque champ saisi par l'utilisateur (RG-GOAL-02 : libellé, catégorie, cible > 0, unité).
const RULES = Object.freeze({
  label: isText,
  category: (v) => CATEGORIES.includes(v),
  targetValue: (v) => isNumber(v) && v > 0,
  unit: (v) => UNITS.includes(v),
});
const FIELDS = Object.keys(RULES);

function normalize(field, value) {
  return field === 'label' && typeof value === 'string' ? value.trim() : value;
}

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Création : les 4 champs sont obligatoires. Tout autre champ (goalId, userId, status,
// currentValue…) est ignoré : il est fixé par le serveur.
// Renvoie { ok: true, goal } ou { ok: false, fields }.
export function validateGoalCreation(input) {
  if (!isObject(input)) return { ok: false, fields: ['body'] };
  const goal = {};
  const fields = [];
  for (const field of FIELDS) {
    const value = normalize(field, input[field]);
    if (RULES[field](value)) goal[field] = value;
    else fields.push(field);
  }
  return fields.length ? { ok: false, fields } : { ok: true, goal };
}

// Modification partielle : seuls les champs présents sont contrôlés.
export function validateGoalPatch(input) {
  if (!isObject(input)) return { ok: false, fields: ['body'] };
  const changes = {};
  const fields = [];
  for (const field of FIELDS) {
    if (!(field in input)) continue;
    const value = normalize(field, input[field]);
    if (RULES[field](value)) changes[field] = value;
    else fields.push(field);
  }
  if (fields.length) return { ok: false, fields };
  if (Object.keys(changes).length === 0) return { ok: false, fields: ['body'] };
  return { ok: true, changes };
}

// Progression : nombre positif ou nul (RG-GOAL-08). Dépasser la cible est accepté (L1 A8).
export function isValidProgress(value) {
  return isNumber(value) && value >= 0;
}

export function canTransition(from, to) {
  return Boolean(ALLOWED_FROM[to]?.includes(from));
}

export const goalErrors = {
  // Objectif inexistant OU appartenant à quelqu'un d'autre : même réponse, pour ne pas
  // révéler l'existence des objectifs des autres (ACC-GOAL, « changer l'id dans l'URL »).
  notFound: () => new HttpError(404, 'GOAL_NOT_FOUND', 'Objectif introuvable.'),
  invalid: () => new HttpError(400, 'VALIDATION_ERROR', 'Certaines valeurs ne sont pas acceptées.'),
  notEditable: () => new HttpError(409, 'GOAL_NOT_EDITABLE', "Cet objectif n'est plus modifiable dans son état actuel."),
  transition: () => new HttpError(409, 'GOAL_TRANSITION_NOT_ALLOWED', "Cette action n'est pas possible dans l'état actuel de l'objectif."),
};

const today = () => new Date().toISOString().slice(0, 10);

// Service métier. `identity` vient TOUJOURS du jeton validé (withAuth) : chaque accès au
// stockage est filtré par identity.userId, aucun identifiant d'utilisateur n'est lu dans la requête.
//
// repository :
//   listByUser(userId)                              → objectifs (ordre de création)
//   findByUser(userId, goalId)                      → objectif ou null
//   create(userId, goal)                            → objectif créé
//   updateByUser(userId, goalId, changes, status)   → objectif ou null ; ne modifie que si
//                                                     l'objectif est encore dans l'état `status`
//                                                     (deux actions simultanées ne se contredisent pas)
export function createGoalService({ repository, now = today }) {
  async function find(identity, goalId) {
    const goal = typeof goalId === 'string' && goalId ? await repository.findByUser(identity.userId, goalId) : null;
    if (!goal) throw goalErrors.notFound();
    return goal;
  }

  async function save(identity, goal, changes, conflict) {
    const saved = await repository.updateByUser(identity.userId, goal.goalId, changes, goal.status);
    if (!saved) throw conflict(); // l'état a changé entre la lecture et l'écriture
    return saved;
  }

  return {
    list: (identity) => repository.listByUser(identity.userId),

    get: (identity, goalId) => find(identity, goalId),

    // US-GOAL-01 : création à l'état ACTIVE, progression à 0 (RG-GOAL-03).
    async create(identity, input) {
      const result = validateGoalCreation(input);
      if (!result.ok) throw goalErrors.invalid();
      return repository.create(identity.userId, {
        ...result.goal, currentValue: 0, status: 'ACTIVE', startDate: now(), endDate: null,
      });
    },

    // US-GOAL-02 : modification, seulement à l'état ACTIVE.
    async update(identity, goalId, input) {
      const goal = await find(identity, goalId);
      if (goal.status !== 'ACTIVE') throw goalErrors.notEditable();
      const result = validateGoalPatch(input);
      if (!result.ok) throw goalErrors.invalid();
      return save(identity, goal, result.changes, goalErrors.notEditable);
    },

    // US-GOAL-04 : progression, jamais négative, seulement à l'état ACTIVE.
    async updateProgress(identity, goalId, input) {
      const goal = await find(identity, goalId);
      if (goal.status !== 'ACTIVE') throw goalErrors.notEditable();
      const value = isObject(input) ? input.currentValue : undefined;
      if (!isValidProgress(value)) throw goalErrors.invalid();
      return save(identity, goal, { currentValue: value }, goalErrors.notEditable);
    },

    // US-GOAL-03 : suspendre ou clôturer.
    async changeStatus(identity, goalId, input) {
      const status = isObject(input) ? input.status : undefined;
      if (!GOAL_STATUSES.includes(status)) throw goalErrors.invalid();
      const goal = await find(identity, goalId);
      if (!canTransition(goal.status, status)) throw goalErrors.transition();
      const changes = { status };
      if (status === 'CLOSED' && !goal.endDate) changes.endDate = now();
      return save(identity, goal, changes, goalErrors.transition);
    },
  };
}

// Stockage en mémoire, pour les tests (même interface que le dépôt Supabase).
// `goals` : objectifs au format API, chacun avec son userId (comme HAC-DATA-001).
export function createInMemoryGoalRepository(goals = []) {
  const rows = structuredClone(goals);
  let seq = 0;
  const strip = ({ userId: _u, ...goal }) => structuredClone(goal);
  const own = (userId, goalId) => rows.find((g) => g.userId === userId && g.goalId === goalId);
  return {
    async listByUser(userId) {
      return rows.filter((g) => g.userId === userId).map(strip);
    },
    async findByUser(userId, goalId) {
      const goal = own(userId, goalId);
      return goal ? strip(goal) : null;
    },
    async create(userId, goal) {
      const row = { goalId: `goal-new-${++seq}`, ...structuredClone(goal), userId };
      rows.push(row);
      return strip(row);
    },
    async updateByUser(userId, goalId, changes, status) {
      const goal = own(userId, goalId);
      if (!goal || goal.status !== status) return null;
      Object.assign(goal, changes);
      return strip(goal);
    },
  };
}
