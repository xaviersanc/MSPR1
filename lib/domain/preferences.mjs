// Règles de gestion des préférences (F2, US-PREF-01 et 02).
// Sources : HAC-PROD-001 §6 (RG-PREF), HAC-ACC-001 REC-06.
// Module pur, sans Next.js ni Supabase : le stockage est injecté (Supabase en production,
// mémoire dans les tests).
import { HttpError } from '../errors.js';

export const THEMES = Object.freeze(['ACTIVITE', 'SOMMEIL', 'HYDRATATION', 'STRESS', 'NUTRITION']);
export const FREQUENCES = Object.freeze(['QUOTIDIEN', 'HEBDOMADAIRE', 'AUCUN']);
export const MOMENTS = Object.freeze(['MATIN', 'MIDI', 'SOIR']);

// Champs modifiables et leur règle. Tout autre champ (preferenceId, userId…) est ignoré :
// il est fixé par le serveur, jamais par le client.
const RULES = Object.freeze({
  themePrioritaire: (v) => THEMES.includes(v),
  frequenceRappel: (v) => FREQUENCES.includes(v),
  momentPrefere: (v) => MOMENTS.includes(v),
  notifications: (v) => typeof v === 'boolean',
  participationDefis: (v) => typeof v === 'boolean',
});

export const EDITABLE_FIELDS = Object.freeze(Object.keys(RULES));

// Valide une modification partielle.
// Renvoie { ok: true, changes } ou { ok: false, fields } (champs refusés, pour le diagnostic).
export function validatePreferencesPatch(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, fields: ['body'] };

  const changes = {};
  const fields = [];
  for (const [field, isValid] of Object.entries(RULES)) {
    if (!(field in input)) continue; // champ absent : inchangé
    if (isValid(input[field])) changes[field] = input[field];
    else fields.push(field); // toute autre valeur est refusée (RG-PREF-02 à 05)
  }
  if (fields.length) return { ok: false, fields };
  if (Object.keys(changes).length === 0) return { ok: false, fields: ['body'] }; // rien à modifier
  return { ok: true, changes };
}

export const preferencesErrors = {
  notFound: () => new HttpError(404, 'PREFERENCES_NOT_FOUND', 'Aucune préférence enregistrée pour ce compte.'),
  invalid: () => new HttpError(400, 'VALIDATION_ERROR', 'Certaines valeurs ne sont pas acceptées.'),
};

// Service métier. `identity` vient TOUJOURS du jeton validé (withAuth) : l'utilisateur ne
// lit et ne modifie que ses propres préférences, aucun identifiant n'est lu dans la requête.
//
// repository : { findByUser(userId), updateByUser(userId, changes) } → préférences ou null.
export function createPreferencesService({ repository }) {
  return {
    async get(identity) {
      const prefs = await repository.findByUser(identity.userId);
      if (!prefs) throw preferencesErrors.notFound();
      return prefs;
    },

    async update(identity, input) {
      const result = validatePreferencesPatch(input);
      if (!result.ok) throw preferencesErrors.invalid();
      const prefs = await repository.updateByUser(identity.userId, result.changes);
      if (!prefs) throw preferencesErrors.notFound();
      return prefs;
    },
  };
}

// Stockage en mémoire, pour les tests (même interface que le dépôt Supabase).
export function createInMemoryPreferencesRepository(byUser = {}) {
  const store = new Map(Object.entries(structuredClone(byUser)));
  return {
    async findByUser(userId) {
      return store.has(userId) ? structuredClone(store.get(userId)) : null;
    },
    async updateByUser(userId, changes) {
      if (!store.has(userId)) return null;
      const next = { ...store.get(userId), ...changes };
      store.set(userId, next);
      return structuredClone(next);
    },
  };
}
