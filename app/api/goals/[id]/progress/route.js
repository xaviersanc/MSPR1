import { getGoalService } from '@/lib/goals/service';
import { createGoalRoutes } from '@/lib/goals/routes';

export const dynamic = 'force-dynamic';

// Progression d'un objectif ACTIVE : { currentValue } positif ou nul.
export const PATCH = createGoalRoutes({ getService: getGoalService }).progress;
