import { getGoalService } from '@/lib/goals/service';
import { createGoalRoutes } from '@/lib/goals/routes';

export const dynamic = 'force-dynamic';

// Objectifs de l'utilisateur connecté : identité issue du jeton, jamais de l'URL ni du corps.
const routes = createGoalRoutes({ getService: getGoalService });

export const GET = routes.list;
export const POST = routes.create;
