import { HttpError } from '@/lib/api/v1/server/auth';
import { certificateRoute, reviewCertificate } from '@/lib/api/v1/server/certificates';

export const POST = certificateRoute<{ params: Promise<{ id: string }> }>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => { throw new HttpError(400, 'The body must be JSON.'); });
  return reviewCertificate(caller, Number((await params).id), body);
});
