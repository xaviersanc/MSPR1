import 'server-only';
import { createChallengeService } from '@/lib/domain/challenges.mjs';
import { createSupabaseChallengeRepository } from '@/lib/challenges/repository';

// Service des défis côté utilisateur, branché sur Supabase.
export function getChallengeService() {
  return createChallengeService({ repository: createSupabaseChallengeRepository() });
}
