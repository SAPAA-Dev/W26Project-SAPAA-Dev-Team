import { HttpError, route } from '@/lib/api/v1/server/auth';
import { reviewCondition } from '@/lib/api/v1/server/orgConditions';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return reviewCondition(caller, (await params).id, body);
});
