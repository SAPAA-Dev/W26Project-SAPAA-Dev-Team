import { HttpError, route } from '@/lib/api/v1/server/auth';
import { createSiteAsset, listSiteAssets } from '@/lib/api/v1/server/assets';

type Ctx = { params: Promise<{ slug: string }> };

export const GET = route<Ctx>(async (caller, _req, { params }) => listSiteAssets(caller, (await params).slug));

export const POST = route<Ctx>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return createSiteAsset(caller, (await params).slug, body);
});
