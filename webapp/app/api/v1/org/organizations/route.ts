import { route } from '@/lib/api/v1/server/auth';
import { listOrganizations } from '@/lib/api/v1/server/orgSites';

export const GET = route(async (caller) => listOrganizations(caller));
