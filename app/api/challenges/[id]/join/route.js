import { getChallengeService } from '@/lib/challenges/service';
import { createChallengeRoutes } from '@/lib/challenges/routes';

export const dynamic = 'force-dynamic';

// Rejoindre un défi OPEN ; une seule participation ACTIVE par défi.
export const POST = createChallengeRoutes({ getService: getChallengeService }).join;
