import { HttpError, route } from '@/lib/api/v1/server/auth';
import { createWorkOrder, listWorkOrders } from '@/lib/api/v1/server/workOrders';

export const GET = route((caller, request) => listWorkOrders(caller, request));

export const POST = route(async (caller, request) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return createWorkOrder(caller, body);
});
