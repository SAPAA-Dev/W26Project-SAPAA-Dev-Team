import { HttpError, route } from '@/lib/api/v1/server/auth';
import { signUpForWorkPartyRole } from '@/lib/api/v1/server/workParties';

type Context = { params: Promise<{ id: string }> };

/** US 11.0.2: the caller signs up for one role. The database checks the certificates and the open spots. */
export const POST = route<Context>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return signUpForWorkPartyRole(caller, (await params).id, body);
});
