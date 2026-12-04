// Santé de PULSE (GET /api/health) : base joignable et données de démo présentes.
//
// ANO-03 : PULSE ne lit JAMAIS les tables du simulateur d'authentification (`users`,
// `sessions`, `app_settings`), ACC-AUTH-10 (condition bloquante). Le contrôle porte donc sur
// une table de PULSE, `challenges`, remplie par le même seed que le reste des données de démo.
// Réponse volontairement minimale : aucun détail technique ni secret.
export const PULSE_HEALTH_TABLE = 'challenges';

export async function checkHealth(db) {
  try {
    const { count, error } = await db
      .from(PULSE_HEALTH_TABLE)
      .select('challenge_id', { count: 'exact', head: true });
    if (error) throw error;
    // Base joignable mais seed jamais lancé : les écrans n'auraient aucune donnée.
    if (!count) return { status: 503, body: { status: 'degraded', database: 'up', data: 'empty' } };
    return { status: 200, body: { status: 'ok', database: 'up', data: 'seeded' } };
  } catch {
    return { status: 503, body: { status: 'degraded', database: 'down' } };
  }
}
