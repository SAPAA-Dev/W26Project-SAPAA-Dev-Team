import { HttpError } from '@/lib/api/v1/server/auth';
import { certificateRoute, listCertificates, saveCertificate } from '@/lib/api/v1/server/certificates';

export const GET = certificateRoute(async (caller, request) => {
  const person = new URL(request.url).searchParams.get('person');
  if (person !== null && !/^[1-9]\d*$/.test(person)) throw new HttpError(400, 'Invalid person.');
  return listCertificates(caller, person === null ? undefined : Number(person));
});

export const POST = certificateRoute(async (caller, request) => {
  const body = await request.json().catch(() => { throw new HttpError(400, 'The body must be JSON.'); });
  return saveCertificate(caller, body);
});
