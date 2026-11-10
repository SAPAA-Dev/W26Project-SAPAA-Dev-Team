import { HttpError, route } from '@/lib/api/v1/server/auth';
import { saveSiteBoundary } from '@/lib/api/v1/server/orgSites';

type Ctx = { params: Promise<{ slug: string }> };

export const PUT = route<Ctx>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return saveSiteBoundary(caller, (await params).slug, body);
});
