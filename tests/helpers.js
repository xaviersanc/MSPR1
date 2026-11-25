import bcrypt from 'bcryptjs';

// Dépôt en mémoire pour tester le service d'auth sans Supabase.
export function memoryRepo({ unavailable = false, failing = false } = {}) {
  const users = [
    { id: 'usr-10027', email: 'alex.martin@demo.healthaicoach.fr', display_name: 'Alex Martin', role: 'USER', account_status: 'ACTIVE', password_hash: bcrypt.hashSync('DemoPassword!', 4) },
    { id: 'usr-10029', email: 'thomas.roy@demo.healthaicoach.fr', display_name: 'Thomas Roy', role: 'USER', account_status: 'DISABLED', password_hash: bcrypt.hashSync('DemoPassword!', 4) },
    { id: 'adm-10001', email: 'lea.bernard@demo.healthaicoach.fr', display_name: 'Léa Bernard', role: 'FUNCTIONAL_ADMIN', account_status: 'ACTIVE', password_hash: bcrypt.hashSync('AdminDemo!', 4) },
  ];
  const sessions = [];
  const boom = () => { if (failing) throw new Error('db down'); };
  return {
    sessions,
    state: { unavailable },
    async isUnavailable() { boom(); return this.state.unavailable; },
    async findUserByEmail(email) { boom(); return users.find((u) => u.email === email) ?? null; },
    async findUserById(id) { boom(); return users.find((u) => u.id === id) ?? null; },
    async createSession(s) { boom(); sessions.push({ user_id: s.userId, token_hash: s.tokenHash, expires_at: s.expiresAt }); },
    async findSession(h) { boom(); return sessions.find((s) => s.token_hash === h) ?? null; },
  };
}

export const ALEX = { email: 'alex.martin@demo.healthaicoach.fr', password: 'DemoPassword!' };
