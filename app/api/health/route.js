import { getDb } from '@/lib/supabase';
import { checkHealth } from '@/lib/health.js';

export const dynamic = 'force-dynamic';

// GET /api/health : vérifie le déploiement, la connexion Supabase et la présence des données
// de démo, sans lire aucune table du simulateur d'authentification (ANO-03, voir lib/health.js).
export async function GET() {
  let db;
  try {
    db = getDb();
  } catch {
    return Response.json({ status: 'degraded', database: 'down' }, { status: 503 });
  }
  const { status, body } = await checkHealth(db);
  return Response.json(body, { status });
}
