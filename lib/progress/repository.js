import 'server-only';
import { getDb } from '@/lib/supabase';
import { goalFromRow, listGoalRows } from '@/lib/goals/repository';
import { challengeFromRow, listChallengeRows, listParticipationRows, participationFromRow } from '@/lib/challenges/repository';

// Stockage Supabase de la synthèse de progression (F5). Tout est filtré par user_id, sauf
// les défis (données partagées, sans participant).

const METRIC_COLUMNS = 'metric_id, period_start, period_end, metric_type, label, value, unit';

function metricFromRow(row) {
  return {
    metricId: row.metric_id,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    metricType: row.metric_type,
    label: row.label,
    value: Number(row.value),
    unit: row.unit,
  };
}

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

export function createSupabaseProgressRepository(getClient = getDb) {
  const db = () => getClient();
  return {
    async listMetrics(userId) {
      const rows = unwrap(await db().from('progress_metrics').select(METRIC_COLUMNS).eq('user_id', userId)
        .order('period_start', { ascending: true }).order('metric_id', { ascending: true }));
      return rows.map(metricFromRow);
    },
    listGoals: async (userId) => unwrap(await listGoalRows(db(), userId)).map(goalFromRow),
    listParticipations: async (userId) => unwrap(await listParticipationRows(db(), userId)).map(participationFromRow),
    listChallenges: async () => unwrap(await listChallengeRows(db())).map(challengeFromRow),
  };
}
