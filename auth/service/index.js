import 'server-only';
import { getDb } from '../../lib/supabase.js';
import { createAuthService } from './authService.js';
import { createSupabaseRepo } from './supabaseRepo.js';

export const getAuthService = () => createAuthService(createSupabaseRepo(getDb()));
