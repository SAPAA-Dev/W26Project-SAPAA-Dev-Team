import { route } from '@/lib/api/v1/server/auth';
import { listVolunteerWorkParties } from '@/lib/api/v1/server/workParties';

export const GET = route((caller) => listVolunteerWorkParties(caller));
