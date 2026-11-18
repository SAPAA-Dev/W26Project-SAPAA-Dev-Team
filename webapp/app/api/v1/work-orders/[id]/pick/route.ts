import { route } from '@/lib/api/v1/server/auth';
import { pickWorkOrder } from '@/lib/api/v1/server/workOrders';

type Context = { params: Promise<{ id: string }> };

/** An approved person picks up an order that is open to everyone. Several people can pick it. */
export const POST = route<Context>(async (caller, _request, { params }) =>
  pickWorkOrder(caller, (await params).id),
);
