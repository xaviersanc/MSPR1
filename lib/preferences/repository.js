import 'server-only';
import { getDb } from '@/lib/supabase';

// Stockage Supabase des préférences (F2).
// Correspondance colonnes (snake_case, db/schema.sql) ↔ propriétés de l'API (camelCase, HAC-DATA-001).
// Chaque requête est filtrée par user_id : c'est la garantie qu'on ne touche qu'aux données
// de l'utilisateur connecté. user_id n'est jamais renvoyé au client.

const COLUMNS = 'preference_id, theme_prioritaire, notifications, frequence_rappel, moment_prefere, participation_defis';

const TO_COLUMN = {
  themePrioritaire: 'theme_prioritaire',
  notifications: 'notifications',
  frequenceRappel: 'frequence_rappel',
  momentPrefere: 'moment_prefere',
  participationDefis: 'participation_defis',
};

function fromRow(row) {
  return {
    preferenceId: row.preference_id,
    themePrioritaire: row.theme_prioritaire,
    notifications: row.notifications,
    frequenceRappel: row.frequence_rappel,
    momentPrefere: row.moment_prefere,
    participationDefis: row.participation_defis,
  };
}

// Les erreurs Supabase sont relancées : errorResponse (lib/http.js) en fait un 500 générique,
// sans message de la base côté client ni dans les journaux.
function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

export function createSupabasePreferencesRepository(getClient = getDb) {
  const db = () => getClient();
  return {
    async findByUser(userId) {
      const row = unwrap(await db().from('preferences').select(COLUMNS).eq('user_id', userId).maybeSingle());
      return row ? fromRow(row) : null;
    },

    async updateByUser(userId, changes) {
      const patch = {};
      for (const [field, value] of Object.entries(changes)) {
        if (TO_COLUMN[field]) patch[TO_COLUMN[field]] = value;
      }
      const row = unwrap(await db().from('preferences').update(patch).eq('user_id', userId).select(COLUMNS).maybeSingle());
      return row ? fromRow(row) : null; // aucune ligne : l'utilisateur n'a pas de préférences
    },
  };
}
