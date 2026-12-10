import { getChallengeService } from '@/lib/challenges/service';
import { createChallengeRoutes } from '@/lib/challenges/routes';

export const dynamic = 'force-dynamic';

export const GET = createChallengeRoutes({ getService: getChallengeService }).get;
