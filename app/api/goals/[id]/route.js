import { getGoalService } from '@/lib/goals/service';
import { createGoalRoutes } from '@/lib/goals/routes';

export const dynamic = 'force-dynamic';

// Un objectif de l'utilisateur connecté (celui d'un autre : 404).
const routes = createGoalRoutes({ getService: getGoalService });

export const GET = routes.get;
export const PATCH = routes.update;
