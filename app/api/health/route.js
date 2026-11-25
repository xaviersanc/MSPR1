import { getDb } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// GET /api/health : vérifie le déploiement et la connexion Supabase.
// Réponse volontairement minimale : aucun détail technique ni secret.
export async function GET() {
  try {
    const { error } = await getDb().from('app_settings').select('key').limit(1);
    if (error) throw error;
    return Response.json({ status: 'ok', database: 'up' });
  } catch {
    return Response.json({ status: 'degraded', database: 'down' }, { status: 503 });
  }
}
