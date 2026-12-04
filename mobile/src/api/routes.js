// Routes serveur utilisées par l'application (un seul endroit à modifier).
//
// - Session : routes de M1 (cookie httpOnly posé par POST /api/session).
// - F2 à F5 : routes de M2 (PR #24 et #40), protégées par withAuth : l'identité vient du cookie,
//   jamais d'un identifiant dans l'URL ou le corps. L'id de l'URL désigne un objectif ou un défi.
//   Format : JSON camelCase ; erreur = { code, message } avec les codes de src/lib/labels.js
//   (VALIDATION_ERROR 400, GOAL_NOT_FOUND / CHALLENGE_NOT_FOUND / PREFERENCES_NOT_FOUND 404,
//   GOAL_NOT_EDITABLE / GOAL_TRANSITION_NOT_ALLOWED / ALREADY_JOINED / CHALLENGE_CLOSED /
//   CHALLENGE_UPCOMING / NOT_PARTICIPATING 409).
const id = (value) => encodeURIComponent(value);

export const ROUTES = {
  session: '/api/session', //                     POST (connexion) · GET (identité) · DELETE (déconnexion)

  preferences: '/api/preferences', //             GET → préférences | PATCH (partiel) { themePrioritaire, frequenceRappel, momentPrefere, notifications, participationDefis }

  goals: '/api/goals', //                         GET → liste | POST { label, category, targetValue, unit } → 201
  goal: (goalId) => `/api/goals/${id(goalId)}`, // PATCH { label, category, targetValue, unit } (ACTIVE seulement)
  goalProgress: (goalId) => `/api/goals/${id(goalId)}/progress`, // PATCH { currentValue } (>= 0)
  goalStatus: (goalId) => `/api/goals/${id(goalId)}/status`, //     PATCH { status: 'SUSPENDED' | 'CLOSED' }

  challenges: '/api/challenges', //                GET → défis + myParticipation (la plus récente)
  challengeJoin: (challengeId) => `/api/challenges/${id(challengeId)}/join`, //   POST → 201 (OPEN seulement, sans doublon)
  challengeLeave: (challengeId) => `/api/challenges/${id(challengeId)}/leave`, // POST → participation LEFT

  progress: '/api/progress', //                    GET → { period, metrics, missingMetrics, goals, participations, counts }
};
