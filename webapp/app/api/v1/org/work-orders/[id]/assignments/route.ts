import { HttpError, route } from '@/lib/api/v1/server/auth';
import { assignPerson, listAssignments, removeAssignment } from '@/lib/api/v1/server/workOrders';

type Context = { params: Promise<{ id: string }> };

export const GET = route<Context>(async (caller, _request, { params }) =>
  listAssignments(caller, (await params).id),
);

export const POST = route<Context>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return assignPerson(caller, (await params).id, body);
});

export const DELETE = route<Context>(async (caller, request, { params }) => {
  const personId = new URL(request.url).searchParams.get('personId') ?? '';
  return removeAssignment(caller, (await params).id, personId);
});
