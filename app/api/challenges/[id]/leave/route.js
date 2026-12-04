import { getChallengeService } from '@/lib/challenges/service';
import { createChallengeRoutes } from '@/lib/challenges/routes';

export const dynamic = 'force-dynamic';

// Quitter un défi : la participation ACTIVE passe à LEFT.
export const POST = createChallengeRoutes({ getService: getChallengeService }).leave;
