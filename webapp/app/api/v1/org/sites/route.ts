import { HttpError, route } from '@/lib/api/v1/server/auth';
import { createOrgSite, listOrgSites } from '@/lib/api/v1/server/orgSites';

export const GET = route(async (caller, request) => listOrgSites(caller, request));

export const POST = route(async (caller, request) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return createOrgSite(caller, body);
});
