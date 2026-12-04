import { getGoalService } from '@/lib/goals/service';
import { createGoalRoutes } from '@/lib/goals/routes';

export const dynamic = 'force-dynamic';

// Changement d'état : { status: 'SUSPENDED' | 'CLOSED' }.
export const PATCH = createGoalRoutes({ getService: getGoalService }).status;
