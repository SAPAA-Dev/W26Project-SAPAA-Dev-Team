import { HttpError, route } from '@/lib/api/v1/server/auth';
import { createSiteCondition, listSiteConditions } from '@/lib/api/v1/server/conditions';

type Ctx = { params: Promise<{ slug: string }> };

export const GET = route<Ctx>(async (caller, _req, { params }) => listSiteConditions(caller, (await params).slug));

export const POST = route<Ctx>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return createSiteCondition(caller, (await params).slug, body);
});
