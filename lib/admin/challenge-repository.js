import 'server-only';
import { getDb } from '@/lib/supabase';

// Stockage Supabase des défis pour l'administration (F6).
// Fait la correspondance entre les colonnes de la base (snake_case, db/schema.sql)
// et les propriétés utilisées par lib/domain (camelCase, comme HAC-DATA-001).
// Ne lit que la table `challenges` : aucune donnée de participant (RG-ADM-06).

const COLUMNS = 'challenge_id, title, category, description, start_date, end_date, target_value, unit, status, created_by';

function fromRow(row) {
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
    createdBy: row.created_by,
  };
}

function toRow(challenge) {
  const row = {
    title: challenge.title,
    category: challenge.category,
    description: challenge.description,
    start_date: challenge.startDate,
    end_date: challenge.endDate,
    target_value: challenge.targetValue,
    unit: challenge.unit,
    status: challenge.status,
  };
  if (challenge.createdBy !== undefined) row.created_by = challenge.createdBy;
  return row;
}

// Les erreurs Supabase sont relancées telles quelles : le service les transforme en 500
// générique et ne les montre jamais à l'utilisateur.
function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

// La connexion n'est ouverte qu'au premier accès réel : un utilisateur refusé (401/403)
// ne déclenche aucun appel à la base, et une configuration absente ne masque pas le refus.
export function createSupabaseChallengeRepository(getClient = getDb) {
  const db = () => getClient();
  return {
    async list() {
      const rows = unwrap(await db().from('challenges').select(COLUMNS).order('challenge_id'));
      return rows.map(fromRow);
    },
    async get(id) {
      const row = unwrap(await db().from('challenges').select(COLUMNS).eq('challenge_id', id).maybeSingle());
      return row ? fromRow(row) : null;
    },
    async create(challenge) {
      const row = unwrap(await db().from('challenges').insert(toRow(challenge)).select(COLUMNS).single());
      return fromRow(row);
    },
    async update(id, challenge) {
      const { created_by: _ignored, ...changes } = toRow(challenge);
      const row = unwrap(await db().from('challenges').update(changes).eq('challenge_id', id).select(COLUMNS).single());
      return fromRow(row);
    },
  };
}
