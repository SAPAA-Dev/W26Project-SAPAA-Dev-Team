import { HttpError, route } from '@/lib/api/v1/server/auth';
import { updateSiteAsset } from '@/lib/api/v1/server/assets';

type Context = { params: Promise<{ slug: string; id: string }> };

export const PATCH = route<Context>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  const { slug, id } = await params;
  return updateSiteAsset(caller, slug, id, body);
});
