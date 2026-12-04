import 'server-only';
import { createProgressService } from '@/lib/domain/progress.mjs';
import { createSupabaseProgressRepository } from '@/lib/progress/repository';

// Service de la synthèse de progression, branché sur Supabase.
export function getProgressService() {
  return createProgressService({ repository: createSupabaseProgressRepository() });
}
