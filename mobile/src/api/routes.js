// Contrat des routes serveur utilisées par l'application (un seul endroit à modifier).
//
// - Session : routes livrées par M1 (cookie httpOnly posé par POST /api/session).
// - F2 à F5 : PROPOSITION de contrat pour les routes de M2 (Emma), à valider ensemble
//   (audit du 27/11 : « fixer avec Emma le contrat des routes F2 à F5 »). Elles seront protégées
//   par withAuth : l'identité vient du cookie, jamais d'un identifiant dans l'URL ou le corps.
//   Format : JSON camelCase ; erreur = { code, message } avec les codes de src/lib/labels.js
//   (VALIDATION_ERROR 400, *_NOT_FOUND 404, GOAL_NOT_EDITABLE / GOAL_TRANSITION_NOT_ALLOWED /
//   ALREADY_JOINED / CHALLENGE_CLOSED / CHALLENGE_UPCOMING / NOT_PARTICIPATING 409).
const id = (value) => encodeURIComponent(value);

export const ROUTES = {
  session: '/api/session', //                     POST (connexion) · GET (identité) · DELETE (déconnexion)

  preferences: '/api/preferences', //             GET → préférences | PATCH (partiel, route de M2) { themePrioritaire, frequenceRappel, momentPrefere, notifications, participationDefis }

  goals: '/api/goals', //                         GET → liste | POST { label, category, targetValue, unit } → 201
  goal: (goalId) => `/api/goals/${id(goalId)}`, // PATCH { label, category, targetValue, unit }
  goalProgress: (goalId) => `/api/goals/${id(goalId)}/progress`, // PUT { currentValue }
  goalStatus: (goalId) => `/api/goals/${id(goalId)}/status`, //     PUT { status: 'SUSPENDED' | 'CLOSED' }

  challenges: '/api/challenges', //                GET → défis + myParticipation (la plus récente)
  challengeParticipation: (challengeId) => `/api/challenges/${id(challengeId)}/participation`, // POST (rejoindre) · DELETE (quitter)

  progress: '/api/progress', //                    GET → { period, metrics, goals, participations, counts }
};
