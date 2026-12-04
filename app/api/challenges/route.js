import { getChallengeService } from '@/lib/challenges/service';
import { createChallengeRoutes } from '@/lib/challenges/routes';

export const dynamic = 'force-dynamic';

// Défis, chacun avec la participation la plus récente de l'utilisateur connecté.
export const GET = createChallengeRoutes({ getService: getChallengeService }).list;
