import { HttpError, route } from '@/lib/api/v1/server/auth';
import { createCertificationType, listCertificationTypes } from '@/lib/api/v1/server/certificationTypes';

const get = route((caller) => listCertificationTypes(caller));

export async function GET(request: Request, context: unknown) {
  const response = await get(request, context);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const POST = route(async (caller, request) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return createCertificationType(caller, body);
});
