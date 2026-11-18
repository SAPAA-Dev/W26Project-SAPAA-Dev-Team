import { route } from '@/lib/api/v1/server/auth';
import { reopenWorkOrder } from '@/lib/api/v1/server/workOrders';

type Context = { params: Promise<{ id: string }> };

export const POST = route<Context>(async (caller, _request, { params }) =>
  reopenWorkOrder(caller, (await params).id),
);
