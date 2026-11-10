import { HttpError, route } from '@/lib/api/v1/server/auth';
import { createConditionPhotoUpload } from '@/lib/api/v1/server/conditions';

type Ctx = { params: Promise<{ slug: string }> };

/** Step 1 of a photo: { contentType } in, a one-use signed upload URL for the caller's own folder out. */
export const POST = route<Ctx>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return createConditionPhotoUpload(caller, (await params).slug, body);
});
