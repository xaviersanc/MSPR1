// Persistance du service d'auth sur Supabase. Toute erreur est relancée : le service la
// transforme en 503.
// `id:user_id` : alias PostgREST, le service continue de lire `user.id` (clé primaire = user_id).
const USER_COLUMNS = 'id:user_id, email, password_hash, display_name, role, account_status';

export function createSupabaseRepo(db) {
  const check = ({ data, error }) => {
    if (error) throw new Error('db_error');
    return data;
  };
  return {
    async isUnavailable() {
      const row = check(await db.from('app_settings').select('value').eq('key', 'auth_service_unavailable').maybeSingle());
      return row?.value === 'true';
    },
    async findUserByEmail(email) {
      return check(await db.from('users').select(USER_COLUMNS).eq('email', email).maybeSingle());
    },
    async findUserById(id) {
      return check(await db.from('users').select(USER_COLUMNS).eq('user_id', id).maybeSingle());
    },
    async createSession({ userId, tokenHash, expiresAt }) {
      // Purge opportuniste des sessions expirées (inutilisables), sans tâche planifiée.
      // Un échec de purge ne bloque jamais la connexion.
      await db.from('sessions').delete().lt('expires_at', new Date().toISOString()).then(() => {}, () => {});
      check(await db.from('sessions').insert({ user_id: userId, token_hash: tokenHash, expires_at: expiresAt }));
    },
    async findSession(tokenHash) {
      return check(await db.from('sessions').select('user_id, expires_at').eq('token_hash', tokenHash).maybeSingle());
    },
  };
}
