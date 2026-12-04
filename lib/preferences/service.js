import 'server-only';
import { createPreferencesService } from '@/lib/domain/preferences.mjs';
import { createSupabasePreferencesRepository } from '@/lib/preferences/repository';

// Service des préférences branché sur Supabase.
export function getPreferencesService() {
  return createPreferencesService({ repository: createSupabasePreferencesRepository() });
}
