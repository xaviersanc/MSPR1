import { getDb } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// GET /api/health : vérifie le déploiement, la connexion Supabase et la présence des données de démo.
// Réponse volontairement minimale : aucun détail technique ni secret.
export async function GET() {
  try {
    const db = getDb();
    const settings = await db.from('app_settings').select('key').limit(1);
    if (settings.error) throw settings.error;
    // Base joignable mais seed jamais lancé : la connexion de démo serait impossible.
    const { count, error } = await db.from('users').select('user_id', { count: 'exact', head: true });
    if (error) throw error;
    if (!count) return Response.json({ status: 'degraded', database: 'up', data: 'empty' }, { status: 503 });
    return Response.json({ status: 'ok', database: 'up', data: 'seeded' });
  } catch {
    return Response.json({ status: 'degraded', database: 'down' }, { status: 503 });
  }
}
