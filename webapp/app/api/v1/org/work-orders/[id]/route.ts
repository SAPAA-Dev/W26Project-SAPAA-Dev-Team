import { HttpError, route } from '@/lib/api/v1/server/auth';
import { deleteWorkOrder, setWorkOrderAudience, updateWorkOrder } from '@/lib/api/v1/server/workOrders';

type Context = { params: Promise<{ id: string }> };

/**
 * `{ audience }` changes who sees an open order. Any other body edits the order fields.
 * Both are admin only.
 */
export const PATCH = route<Context>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  const id = (await params).id;
  const changesAudience =
    typeof body === 'object' && body !== null && !Array.isArray(body) && 'audience' in body;
  return changesAudience ? setWorkOrderAudience(caller, id, body) : updateWorkOrder(caller, id, body);
});

/**
 * Hides a closed order. The delete is soft: the row, its assignments, its parties and its
 * recorded time stay, so the volunteer hours remain in the reports.
 */
export const DELETE = route<Context>(async (caller, _request, { params }) =>
  deleteWorkOrder(caller, (await params).id),
);
