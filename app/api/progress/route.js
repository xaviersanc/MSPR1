import { getProgressService } from '@/lib/progress/service';
import { createProgressRoutes } from '@/lib/progress/routes';

export const dynamic = 'force-dynamic';

// Synthèse de progression strictement personnelle.
export const GET = createProgressRoutes({ getService: getProgressService }).summary;
