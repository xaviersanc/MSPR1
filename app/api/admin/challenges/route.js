import { getAdminChallengeService } from '@/lib/admin/service';
import { getCurrentIdentity } from '@/lib/admin/identity';

export const dynamic = 'force-dynamic';

// GET /api/admin/challenges : liste des défis (US-ADM-01). Réservé à FUNCTIONAL_ADMIN.
export async function GET() {
  const result = await getAdminChallengeService().listChallenges(await getCurrentIdentity());
  return Response.json(result.body, { status: result.status });
}

// POST /api/admin/challenges : création d'un défi (US-ADM-02).
// Un corps non JSON est traité comme un défi vide : le service contrôle d'abord le rôle, puis renvoie 400.
export async function POST(request) {
  const input = await request.json().catch(() => null);
  const result = await getAdminChallengeService().createChallenge(await getCurrentIdentity(), input);
  return Response.json(result.body, { status: result.status });
}
