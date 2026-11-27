import { getAdminChallengeService } from '@/lib/admin/service';
import { createAdminChallengeRoutes } from '@/lib/admin/routes';

export const dynamic = 'force-dynamic';

// Réservé à FUNCTIONAL_ADMIN : jeton Bearer validé par le service d'auth (lib/admin/routes.js).
const routes = createAdminChallengeRoutes({ getService: getAdminChallengeService });

export const GET = routes.list;
export const POST = routes.create;
