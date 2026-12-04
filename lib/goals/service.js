import 'server-only';
import { createGoalService } from '@/lib/domain/goals.mjs';
import { createSupabaseGoalRepository } from '@/lib/goals/repository';

// Service des objectifs branché sur Supabase.
export function getGoalService() {
  return createGoalService({ repository: createSupabaseGoalRepository() });
}
