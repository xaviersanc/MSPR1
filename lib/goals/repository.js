import 'server-only';
import { getDb } from '@/lib/supabase';

// Stockage Supabase des objectifs (F3).
// Correspondance colonnes (snake_case, db/schema.sql) ↔ propriétés de l'API (camelCase, HAC-DATA-001).
// Chaque requête est filtrée par user_id : c'est la garantie qu'on ne touche qu'aux objectifs
// de l'utilisateur connecté. user_id n'est jamais renvoyé au client.

const COLUMNS = 'goal_id, label, category, target_value, current_value, unit, status, start_date, end_date';

const TO_COLUMN = {
  label: 'label',
  category: 'category',
  targetValue: 'target_value',
  currentValue: 'current_value',
  unit: 'unit',
  status: 'status',
  startDate: 'start_date',
  endDate: 'end_date',
};

export function goalFromRow(row) {
  return {
    goalId: row.goal_id,
    label: row.label,
    category: row.category,
    targetValue: Number(row.target_value),
    currentValue: Number(row.current_value),
    unit: row.unit,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
  };
}

function toRow(fields) {
  const row = {};
  for (const [field, value] of Object.entries(fields)) {
    if (TO_COLUMN[field]) row[TO_COLUMN[field]] = value;
  }
  return row;
}

// Les erreurs Supabase sont relancées : errorResponse (lib/http.js) en fait un 500 générique.
function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

// Ordre d'affichage : création, puis identifiant (les lignes du seed ont la même date).
export const listGoalRows = (db, userId) =>
  db.from('goals').select(COLUMNS).eq('user_id', userId)
    .order('created_at', { ascending: true }).order('goal_id', { ascending: true });

export function createSupabaseGoalRepository(getClient = getDb) {
  const db = () => getClient();
  return {
    async listByUser(userId) {
      return unwrap(await listGoalRows(db(), userId)).map(goalFromRow);
    },

    async findByUser(userId, goalId) {
      const row = unwrap(await db().from('goals').select(COLUMNS).eq('user_id', userId).eq('goal_id', goalId).maybeSingle());
      return row ? goalFromRow(row) : null;
    },

    async create(userId, goal) {
      const row = unwrap(await db().from('goals').insert({ ...toRow(goal), user_id: userId }).select(COLUMNS).single());
      return goalFromRow(row);
    },

    // Mise à jour conditionnelle : seulement si l'objectif est encore dans l'état lu.
    async updateByUser(userId, goalId, changes, status) {
      const row = unwrap(await db().from('goals').update(toRow(changes))
        .eq('user_id', userId).eq('goal_id', goalId).eq('status', status)
        .select(COLUMNS).maybeSingle());
      return row ? goalFromRow(row) : null;
    },
  };
}
