import { getAdminChallengeService } from '@/lib/admin/service';
import { getCurrentIdentity } from '@/lib/admin/identity';

export const dynamic = 'force-dynamic';

// GET /api/admin/challenges/:id : consultation d'un défi, avec `editable` (false si CLOSED).
export async function GET(_request, { params }) {
  const { id } = await params;
  const result = await getAdminChallengeService().getChallenge(await getCurrentIdentity(), id);
  return Response.json(result.body, { status: result.status });
}

// PATCH /api/admin/challenges/:id : modification d'un défi (US-ADM-03). 409 si le défi est CLOSED.
export async function PATCH(request, { params }) {
  const { id } = await params;
  const patch = await request.json().catch(() => null);
  const result = await getAdminChallengeService().updateChallenge(await getCurrentIdentity(), id, patch);
  return Response.json(result.body, { status: result.status });
}
