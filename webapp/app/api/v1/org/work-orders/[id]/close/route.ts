import { route } from '@/lib/api/v1/server/auth';
import { closeWorkOrder } from '@/lib/api/v1/server/workOrders';

type Context = { params: Promise<{ id: string }> };

/** The admin confirms the work and closes the order. Linked conditions become resolved. */
export const POST = route<Context>(async (caller, _request, { params }) =>
  closeWorkOrder(caller, (await params).id),
);
