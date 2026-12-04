import 'server-only';
import { getDb } from '@/lib/supabase';

// Stockage Supabase des défis côté utilisateur et de SES participations (F4).
// Les défis sont lus sans aucune donnée de participant ; les participations sont toujours
// filtrées par user_id, jamais celles des autres (aucun classement, RG-PROG-04).

const CHALLENGE_COLUMNS = 'challenge_id, title, category, description, start_date, end_date, target_value, unit, status';
const PARTICIPATION_COLUMNS = 'participation_id, challenge_id, joined_at, progress_value, status';

// Code PostgreSQL d'une violation d'unicité : ici l'index participations_one_active_per_user_challenge.
const UNIQUE_VIOLATION = '23505';

export function challengeFromRow(row) {
  return {
    challengeId: row.challenge_id,
    title: row.title,
    category: row.category,
    description: row.description,
    startDate: row.start_date,
    endDate: row.end_date,
    targetValue: Number(row.target_value),
    unit: row.unit,
    status: row.status,
  };
}

export function participationFromRow(row) {
  return {
    participationId: row.participation_id,
    challengeId: row.challenge_id,
    joinedAt: row.joined_at,
    progressValue: Number(row.progress_value),
    status: row.status,
  };
}

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

export const listChallengeRows = (db) =>
  db.from('challenges').select(CHALLENGE_COLUMNS).order('challenge_id', { ascending: true });

// Ordre de création : la dernière ligne d'un défi est la participation à retenir.
export const listParticipationRows = (db, userId) =>
  db.from('participations').select(PARTICIPATION_COLUMNS).eq('user_id', userId)
    .order('created_at', { ascending: true }).order('participation_id', { ascending: true });

export function createSupabaseChallengeRepository(getClient = getDb) {
  const db = () => getClient();
  return {
    async listChallenges() {
      return unwrap(await listChallengeRows(db())).map(challengeFromRow);
    },

    async getChallenge(challengeId) {
      const row = unwrap(await db().from('challenges').select(CHALLENGE_COLUMNS).eq('challenge_id', challengeId).maybeSingle());
      return row ? challengeFromRow(row) : null;
    },

    async listParticipations(userId) {
      return unwrap(await listParticipationRows(db(), userId)).map(participationFromRow);
    },

    // L'index unique partiel refuse une seconde participation ACTIVE, même en cas de double
    // clic simultané : on renvoie null, le service répond ALREADY_JOINED.
    async createParticipation(userId, challengeId) {
      const { data, error } = await db().from('participations')
        .insert({ user_id: userId, challenge_id: challengeId, status: 'ACTIVE', progress_value: 0 })
        .select(PARTICIPATION_COLUMNS).single();
      if (error?.code === UNIQUE_VIOLATION) return null;
      if (error) throw error;
      return participationFromRow(data);
    },

    async leaveParticipation(userId, participationId) {
      const row = unwrap(await db().from('participations').update({ status: 'LEFT' })
        .eq('user_id', userId).eq('participation_id', participationId).eq('status', 'ACTIVE')
        .select(PARTICIPATION_COLUMNS).maybeSingle());
      return row ? participationFromRow(row) : null;
    },
  };
}
