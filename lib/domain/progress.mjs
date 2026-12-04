// Synthèse de progression personnelle (F5, US-PROG-01 et 02).
// Sources : HAC-PROD-001 §6 (RG-PROG), HAC-ACC-001 ACC-PROG-01 à 05, REC-10.
// Module pur, sans Next.js ni Supabase : le stockage est injecté.
//
// - Strictement personnelle (RG-PROG-01) : tout est filtré par l'identité du jeton.
// - Aucun classement ni comparaison (RG-PROG-04) : seuls les défis (titre, unité, catégorie)
//   sont joints, jamais d'autre participant.
// - Une donnée absente donne une liste vide, pas une erreur (RG-PROG-03) : l'écran affiche
//   un état vide explicite (cas de démo : Alex n'a ni WELLBEING_CHECKINS ni HYDRATION_DAYS).

export const METRIC_TYPES = Object.freeze([
  'WEEKLY_ACTIVE_DAYS', 'STREAK_DAYS', 'WELLBEING_CHECKINS',
  'CHALLENGES_ACTIVE', 'GOALS_CLOSED', 'HYDRATION_DAYS',
]);

// Période affichée : celle de la métrique la plus récente (null si aucune métrique).
function latestPeriod(metrics) {
  const latest = metrics.reduce((a, m) => (!a || m.periodEnd > a.periodEnd ? m : a), null);
  return latest ? { start: latest.periodStart, end: latest.periodEnd } : null;
}

// repository :
//   listMetrics(userId)          → métriques de l'utilisateur
//   listGoals(userId)            → objectifs de l'utilisateur (ordre de création)
//   listParticipations(userId)   → participations de l'utilisateur (ordre de création)
//   listChallenges()             → défis (titre, catégorie, unité)
export function createProgressService({ repository }) {
  return {
    async summary(identity) {
      const { userId } = identity;
      const [metrics, goals, participations, challenges] = await Promise.all([
        repository.listMetrics(userId),
        repository.listGoals(userId),
        repository.listParticipations(userId),
        repository.listChallenges(),
      ]);
      const byId = new Map(challenges.map((c) => [c.challengeId, c]));
      const present = new Set(metrics.map((m) => m.metricType));
      return {
        period: latestPeriod(metrics),
        metrics,
        missingMetrics: METRIC_TYPES.filter((t) => !present.has(t)),
        goals,
        participations: participations.map((p) => {
          const c = byId.get(p.challengeId);
          return { ...p, title: c?.title ?? p.challengeId, unit: c?.unit ?? '', category: c?.category ?? '' };
        }),
        counts: {
          activeGoals: goals.filter((g) => g.status === 'ACTIVE').length,
          activeParticipations: participations.filter((p) => p.status === 'ACTIVE').length,
        },
      };
    },
  };
}

// Stockage en mémoire, pour les tests. Données au format API, chacune avec son userId.
export function createInMemoryProgressRepository({ metrics = [], goals = [], participations = [], challenges = [] } = {}) {
  const strip = ({ userId: _u, ...row }) => structuredClone(row);
  const mine = (rows, userId) => rows.filter((r) => r.userId === userId).map(strip);
  return {
    listMetrics: async (userId) => mine(metrics, userId),
    listGoals: async (userId) => mine(goals, userId),
    listParticipations: async (userId) => mine(participations, userId),
    listChallenges: async () => structuredClone(challenges),
  };
}
