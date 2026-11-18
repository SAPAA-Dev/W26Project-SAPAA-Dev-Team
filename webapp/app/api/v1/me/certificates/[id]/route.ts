import { HttpError } from '@/lib/api/v1/server/auth';
import { certificateRoute, deleteCertificate } from '@/lib/api/v1/server/certificates';

export const DELETE = certificateRoute<{ params: Promise<{ id: string }> }>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => { throw new HttpError(400, 'Confirm permanent certificate deletion.'); });
  return deleteCertificate(caller, Number((await params).id), body);
});
