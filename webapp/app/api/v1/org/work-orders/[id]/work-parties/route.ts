import { HttpError, route } from '@/lib/api/v1/server/auth';
import { getWorkPartyScheduleOptions, scheduleWorkParty } from '@/lib/api/v1/server/workParties';

type Context = { params: Promise<{ id: string }> };

export const GET = route<Context>(async (caller, _request, { params }) =>
  getWorkPartyScheduleOptions(caller, (await params).id),
);

export const POST = route<Context>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return scheduleWorkParty(caller, (await params).id, body);
});
