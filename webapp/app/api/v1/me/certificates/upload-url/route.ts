import { HttpError } from '@/lib/api/v1/server/auth';
import { certificateRoute, createCertificateUpload } from '@/lib/api/v1/server/certificates';

export const POST = certificateRoute(async (caller, request) => {
  const body = await request.json().catch(() => { throw new HttpError(400, 'The body must be JSON.'); });
  return createCertificateUpload(caller, body);
});
