import { getAuthService } from '@/auth/service';
import { errorResponse, json } from '@/lib/http';

export const dynamic = 'force-dynamic';

// POST /api/v1/auth/login (HAC-API-001). Les propriétés supplémentaires sont ignorées.
export async function POST(request) {
  const body = await request.json().catch(() => null);
  try {
    return json(await getAuthService().login(body));
  } catch (err) {
    return errorResponse(err);
  }
}
