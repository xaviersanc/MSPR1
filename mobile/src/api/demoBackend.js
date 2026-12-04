// FAUX BACKEND DE DÉMONSTRATION (temporaire, M3) – version application, reprise de
// services/api/demoBackend.js avec un stockage injectable (AsyncStorage dans l'app, mémoire
// dans les tests).
// Remplace les API métier de M2 tant qu'elles ne sont pas livrées, pour que les écrans soient
// développés et testés. Il applique les mêmes règles que celles attendues côté serveur
// (HAC-PROD-001 §6) et répond avec les mêmes formats d'erreur.
//
// ⚠️ Ce n'est PAS un contrôle de sécurité : dans la version livrée, ces règles sont appliquées
// par le serveur (M2). Ce fichier est supprimé quand services/api appelle les vraies routes.
//
// Les données sont rangées dans le stockage de l'appareil, sous l'identifiant renvoyé par le
// serveur, pour survivre à un redémarrage (REC-06 : « vérifier après rechargement »).
import { DEMO_DATA } from './demoData.js';
import { ApiError } from './errors.js';

import { CATEGORIES, FREQUENCES, MOMENTS, UNITS } from '../lib/labels.js';

const clone = (v) => JSON.parse(JSON.stringify(v));
const pause = () => new Promise((r) => setTimeout(r, latency)); // simule un aller-retour réseau
const newId = (prefix) => `${prefix}-${Math.random().toString(16).slice(2, 10)}`;
const today = () => new Date().toISOString().slice(0, 10);
const invalid = () => new ApiError(400, 'VALIDATION_ERROR');
const isPositive = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const isNonNegative = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isText = (v) => typeof v === 'string' && v.trim().length > 0;

// ------------------------------------------------------------------ stockage
const storeKey = (uid) => `pulse.demo.${uid}`;

// Stockage clé/valeur asynchrone { getItem, setItem } (interface d'AsyncStorage).
const memory = new Map();
let storage = {
  getItem: async (k) => memory.get(k) ?? null,
  setItem: async (k, v) => { memory.set(k, v); },
};
export function setDemoStorage(next) {
  storage = next;
}

// Délai simulé d'un aller-retour réseau (0 dans les tests).
let latency = 150;
export function setDemoLatency(ms) {
  latency = ms;
}

async function load(uid) {
  const saved = await storage.getItem(storeKey(uid));
  if (saved) return JSON.parse(saved);
  const seed = DEMO_DATA.users[uid];
  return {
    challenges: clone(DEMO_DATA.challenges),
    preferences: seed?.preferences ? clone(seed.preferences) : null,
    goals: seed ? clone(seed.goals) : [],
    participations: seed ? clone(seed.participations) : [],
    metrics: seed ? clone(seed.metrics) : [],
  };
}
async function save(uid, db) {
  await storage.setItem(storeKey(uid), JSON.stringify(db));
}
async function withStore(uid, fn) {
  await pause();
  const db = await load(uid);
  const result = fn(db);
  await save(uid, db);
  return clone(result);
}

// ------------------------------------------------------------------ préférences (F2)
export function getPreferences(uid) {
  return withStore(uid, (db) => {
    if (!db.preferences) throw new ApiError(404, 'PREFERENCES_NOT_FOUND');
    return db.preferences;
  });
}

export function updatePreferences(uid, changes) {
  return withStore(uid, (db) => {
    if (!db.preferences) throw new ApiError(404, 'PREFERENCES_NOT_FOUND');
    const next = { ...db.preferences, ...changes };
    const ok = CATEGORIES.includes(next.themePrioritaire) && FREQUENCES.includes(next.frequenceRappel)
      && MOMENTS.includes(next.momentPrefere) && typeof next.notifications === 'boolean'
      && typeof next.participationDefis === 'boolean';
    if (!ok) throw invalid(); // toute autre valeur est refusée (RG-PREF-02 à 05)
    db.preferences = next;
    return next;
  });
}

// ------------------------------------------------------------------ objectifs (F3)
function findGoal(db, goalId) {
  const goal = db.goals.find((g) => g.goalId === goalId);
  if (!goal) throw new ApiError(404, 'GOAL_NOT_FOUND');
  return goal;
}
function checkGoalFields(g) {
  if (!isText(g.label) || !CATEGORIES.includes(g.category) || !isPositive(g.targetValue) || !UNITS.includes(g.unit)) {
    throw invalid(); // RG-GOAL-02 : libellé, catégorie, cible > 0, unité
  }
}

export function listGoals(uid) {
  return withStore(uid, (db) => db.goals);
}

export function createGoal(uid, input) {
  return withStore(uid, (db) => {
    const goal = { label: input.label?.trim(), category: input.category, targetValue: input.targetValue, unit: input.unit };
    checkGoalFields(goal);
    const created = { goalId: newId('goal'), ...goal, currentValue: 0, status: 'ACTIVE', startDate: today(), endDate: null };
    db.goals.push(created); // RG-GOAL-03 : créé à l'état ACTIVE
    return created;
  });
}

export function updateGoal(uid, goalId, changes) {
  return withStore(uid, (db) => {
    const goal = findGoal(db, goalId);
    if (goal.status !== 'ACTIVE') throw new ApiError(409, 'GOAL_NOT_EDITABLE'); // RG-GOAL-05, 07
    const next = { ...goal, label: changes.label?.trim(), category: changes.category, targetValue: changes.targetValue, unit: changes.unit };
    checkGoalFields(next);
    Object.assign(goal, next);
    return goal;
  });
}

export function updateGoalProgress(uid, goalId, currentValue) {
  return withStore(uid, (db) => {
    const goal = findGoal(db, goalId);
    if (goal.status !== 'ACTIVE') throw new ApiError(409, 'GOAL_NOT_EDITABLE');
    if (!isNonNegative(currentValue)) throw invalid(); // RG-GOAL-08 : jamais négative
    goal.currentValue = currentValue;
    return goal;
  });
}

const ALLOWED_FROM = { SUSPENDED: ['ACTIVE'], CLOSED: ['ACTIVE', 'SUSPENDED'] };
export function changeGoalStatus(uid, goalId, status) {
  return withStore(uid, (db) => {
    const goal = findGoal(db, goalId);
    if (!ALLOWED_FROM[status]?.includes(goal.status)) throw new ApiError(409, 'GOAL_TRANSITION_NOT_ALLOWED');
    goal.status = status;
    return goal;
  });
}

// ------------------------------------------------------------------ défis (F4)
// La participation à retenir est la plus récente : après LEFT, une nouvelle inscription crée
// une nouvelle ligne (décision d'équipe du 2026-11-27).
const latestParticipation = (db, challengeId) =>
  db.participations.filter((p) => p.challengeId === challengeId).at(-1) ?? null;

function findChallenge(db, challengeId) {
  const challenge = db.challenges.find((c) => c.challengeId === challengeId);
  if (!challenge) throw new ApiError(404, 'CHALLENGE_NOT_FOUND');
  return challenge;
}

export function listChallenges(uid) {
  return withStore(uid, (db) =>
    db.challenges.map((c) => ({ ...c, myParticipation: latestParticipation(db, c.challengeId) })));
}

export function joinChallenge(uid, challengeId) {
  return withStore(uid, (db) => {
    const challenge = findChallenge(db, challengeId);
    // Le STATUT enregistré fait foi, jamais les dates (elles sont passées).
    if (challenge.status === 'UPCOMING') throw new ApiError(409, 'CHALLENGE_UPCOMING'); // RG-CHAL-03
    if (challenge.status === 'CLOSED') throw new ApiError(409, 'CHALLENGE_CLOSED'); // RG-CHAL-04
    if (latestParticipation(db, challengeId)?.status === 'ACTIVE') {
      throw new ApiError(409, 'ALREADY_JOINED'); // RG-CHAL-05 : pas de doublon
    }
    const created = { participationId: newId('part'), challengeId, joinedAt: today(), progressValue: 0, status: 'ACTIVE' };
    db.participations.push(created);
    return created;
  });
}

export function leaveChallenge(uid, challengeId) {
  return withStore(uid, (db) => {
    findChallenge(db, challengeId);
    const current = latestParticipation(db, challengeId);
    if (current?.status !== 'ACTIVE') throw new ApiError(409, 'NOT_PARTICIPATING');
    current.status = 'LEFT'; // RG-CHAL-07
    return current;
  });
}

// ------------------------------------------------------------------ progression (F5)
export function progressSummary(uid) {
  return withStore(uid, (db) => {
    const period = db.metrics.length
      ? { start: db.metrics[0].periodStart, end: db.metrics[0].periodEnd }
      : null;
    const participations = db.participations.map((p) => {
      const c = db.challenges.find((x) => x.challengeId === p.challengeId);
      return { ...p, title: c?.title ?? p.challengeId, unit: c?.unit ?? '', category: c?.category ?? '' };
    });
    return {
      period,
      metrics: db.metrics, // strictement personnelles (RG-PROG-01) ; aucun classement (RG-PROG-04)
      goals: db.goals,
      participations,
      counts: {
        activeGoals: db.goals.filter((g) => g.status === 'ACTIVE').length,
        activeParticipations: db.participations.filter((p) => p.status === 'ACTIVE').length,
      },
    };
  });
}
