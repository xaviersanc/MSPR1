import { getAuthService } from '@/auth/service';
import { errorResponse, json } from '@/lib/http';

export const dynamic = 'force-dynamic';

// GET /api/v1/auth/me (HAC-API-001) : identité du porteur du jeton, sans le jeton.
export async function GET(request) {
  const match = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '');
  try {
    return json(await getAuthService().me(match?.[1]));
  } catch (err) {
    return errorResponse(err);
  }
}
