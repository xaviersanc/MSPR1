import 'server-only';
import { createAdminChallengeService } from '@/lib/domain/admin-challenges.mjs';
import { createSupabaseChallengeRepository } from '@/lib/admin/challenge-repository';
import { log } from '@/lib/logger';

// Service admin branché sur Supabase. Le journal ne garde que le type d'erreur :
// ni requête, ni donnée, ni message brut de la base (ACC-SEC-07, condition bloquante sur les journaux).
export function getAdminChallengeService() {
  return createAdminChallengeService({
    repository: createSupabaseChallengeRepository(),
    onError: (err) => log('error', 'admin_challenges_storage_error', { code: String(err?.code ?? ''), reason: err?.name ?? 'Error' }),
  });
}
