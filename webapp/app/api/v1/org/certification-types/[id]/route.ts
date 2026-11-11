import { HttpError, route } from '@/lib/api/v1/server/auth';
import { editCertificationType } from '@/lib/api/v1/server/certificationTypes';

type Context = { params: Promise<{ id: string }> };

export const PATCH = route<Context>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return editCertificationType(caller, (await params).id, body);
});
