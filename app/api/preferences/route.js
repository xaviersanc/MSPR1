import { getPreferencesService } from '@/lib/preferences/service';
import { createPreferencesRoutes } from '@/lib/preferences/routes';

export const dynamic = 'force-dynamic';

// Préférences de l'utilisateur connecté : identité issue du jeton, jamais de l'URL ni du corps.
const routes = createPreferencesRoutes({ getService: getPreferencesService });

export const GET = routes.get;
export const PATCH = routes.update;
