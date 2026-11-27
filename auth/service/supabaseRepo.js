// Persistance du service d'auth sur Supabase. Toute erreur est relancée : le service la
// transforme en 503.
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
      return check(await db.from('users').select('*').eq('email', email).maybeSingle());
    },
    async findUserById(id) {
      return check(await db.from('users').select('*').eq('id', id).maybeSingle());
    },
    async createSession({ userId, tokenHash, expiresAt }) {
      check(await db.from('sessions').insert({ user_id: userId, token_hash: tokenHash, expires_at: expiresAt }));
    },
    async findSession(tokenHash) {
      return check(await db.from('sessions').select('user_id, expires_at').eq('token_hash', tokenHash).maybeSingle());
    },
  };
}
