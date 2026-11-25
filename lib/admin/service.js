import 'server-only';
import { createAdminChallengeService } from '@/lib/domain/admin-challenges.mjs';
import { createSupabaseChallengeRepository } from '@/lib/admin/challenge-repository';

// Service admin branché sur Supabase. Le journal ne garde que le type d'erreur :
// ni requête, ni donnée, ni message brut de la base (ACC-SEC-07, condition bloquante sur les journaux).
export function getAdminChallengeService() {
  return createAdminChallengeService({
    repository: createSupabaseChallengeRepository(),
    onError: (err) => console.error('[admin/challenges] erreur de stockage', err?.code ?? err?.name ?? 'inconnue'),
  });
}
