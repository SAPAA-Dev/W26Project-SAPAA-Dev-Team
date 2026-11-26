import { HttpError, route } from '@/lib/api/v1/server/auth';
import { getOrganization, removeOrganization, renameOrganization } from '@/lib/api/v1/server/organizations';

type Context = { params: Promise<{ id: string }> };

const get = route<Context>(async (caller, _request, { params }) => getOrganization(caller, (await params).id));

export async function GET(request: Request, context: Context) {
  const response = await get(request, context);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const PATCH = route<Context>(async (caller, request, { params }) => {
  const body = await request.json().catch(() => {
    throw new HttpError(400, 'The body must be JSON.');
  });
  return renameOrganization(caller, (await params).id, body);
});

export const DELETE = route<Context>(async (caller, _request, { params }) =>
  removeOrganization(caller, (await params).id),
);
