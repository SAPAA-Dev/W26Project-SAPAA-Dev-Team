import { route } from '@/lib/api/v1/server/auth';
import { listOrganizationWorkParties } from '@/lib/api/v1/server/workParties';

export const GET = route((caller) => listOrganizationWorkParties(caller));
