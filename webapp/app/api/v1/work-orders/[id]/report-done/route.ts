import { HttpError, route } from '@/lib/api/v1/server/auth';
import { reportWorkOrderDone } from '@/lib/api/v1/server/workOrders';

type Context = { params: Promise<{ id: string }> };

/** An assigned person reports the work done. Only an admin confirms and closes the order. */
export const POST = route<Context>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return reportWorkOrderDone(caller, (await params).id, body);
});
