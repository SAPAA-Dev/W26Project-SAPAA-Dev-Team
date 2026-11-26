/** @jest-environment node */
import { DELETE, GET, PATCH } from '@/app/api/v1/org/organizations/[id]/route';

const mockGetUser = jest.fn();
const mockFrom = jest.fn();
const mockRpc = jest.fn();
const mockRead = jest.fn();
const mockSites = jest.fn();
const mockRename = jest.fn();

jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: mockGetUser } }),
  createServerSupabase: () => ({ from: mockFrom, rpc: mockRpc }),
}));

const actorId = '71919694-f04c-4625-9f30-fdf690459109';
const organization = { id: 42, name: 'Demo Land Trust', created_at: '2026-11-01T00:00:00Z' };

function signIn(role: string, approved = true) {
  mockGetUser.mockResolvedValue({ data: { user: { id: actorId, app_metadata: { role, authenticated: approved } } } });
}

function request(method: 'GET' | 'PATCH' | 'DELETE', id = '42', body?: unknown) {
  const req = new Request(`http://localhost/api/v1/org/organizations/${id}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { req, context: { params: Promise.resolve({ id }) } };
}

// Removal also checks Super-User access first, so only the removal function fails.
function mockRemoval(result: unknown) {
  mockRpc.mockImplementation((name: string) => name === 'remove_unlinked_organization'
    ? result
    : { data: true, error: null },
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  signIn('admin');
  mockRead.mockResolvedValue({ data: organization, error: null });
  mockSites.mockResolvedValue({ data: [], error: null });
  mockRename.mockResolvedValue({ error: null });
  mockFrom.mockImplementation((table: string) => {
    if (table === 'organizations') return { select: () => ({ eq: () => ({ maybeSingle: mockRead }) }) };
    if (table === 'sites_pa') return { select: () => ({ eq: () => ({ order: () => ({ order: () => ({ range: mockSites }) }) }) }) };
    throw new Error(`Unexpected table ${table}`);
  });
  mockRpc.mockImplementation((name: string) => name === 'rename_organization'
    ? mockRename()
    : { data: true, error: null },
  );
});

it('(F023 AT1) returns details and linked sites to an approved admin, including archived sites', async () => {
  mockSites.mockResolvedValue({ data: [{ id: 4, namesite: 'Archived Meadow', archived_at: '2026-11-02' }], error: null });
  mockRpc.mockResolvedValue({ data: false, error: null });
  const { req, context } = request('GET');
  const response = await GET(req, context);

  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  expect(await response.json()).toEqual({
    id: 42,
    name: 'Demo Land Trust',
    createdAt: organization.created_at,
    sites: [{ id: 4, name: 'Archived Meadow', archived: true }],
    canManage: false,
  });
});

it('(F023 AT1) returns canManage for an approved Super-User', async () => {
  const { req, context } = request('GET');
  const response = await GET(req, context);

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ id: 42, canManage: true });
  expect(mockRpc).toHaveBeenCalledWith('actor_is_super_user', { p_actor: actorId });
});

it.each(['PGRST202', '42883'])('(F023 AT1, AT4) allows viewing and denies editing if the Super-User function is unavailable (%s)', async (code) => {
  mockRpc.mockResolvedValue({ error: { code, message: 'Undefined function' } });
  const detail = request('GET');
  const edit = request('PATCH', '42', { name: 'Unauthorized rename' });
  const response = await GET(detail.req, detail.context);

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ id: 42, canManage: false });
  expect((await PATCH(edit.req, edit.context)).status).toBe(403);
  expect(mockRename).not.toHaveBeenCalled();
});

it('(F023 AT1) returns 400 for an invalid organization ID', async () => {
  const { req, context } = request('GET', 'not-an-id');
  expect((await GET(req, context)).status).toBe(400);
  expect(mockFrom).not.toHaveBeenCalled();
});

it('(F023 AT1) returns 404 for a missing organization', async () => {
  mockRead.mockResolvedValue({ data: null, error: null });
  const { req, context } = request('GET', '999');
  expect((await GET(req, context)).status).toBe(404);
  expect(mockSites).not.toHaveBeenCalled();
});

it('(F023 AT2) renames the organization with a trimmed name and returns its original ID', async () => {
  const { req, context } = request('PATCH', '42', { name: ' Updated Trust ' });
  const response = await PATCH(req, context);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ id: 42, name: 'Updated Trust' });
  expect(mockRpc).toHaveBeenCalledWith('actor_is_super_user', { p_actor: actorId });
  expect(mockRpc).toHaveBeenCalledWith('rename_organization', { p_id: 42, p_name: 'Updated Trust', p_actor: actorId });
  expect(mockFrom).not.toHaveBeenCalled();
});

it('(F023 AT2) counts characters, not UTF-16 units, against the 200-character limit', async () => {
  const name = '\u{1F333}'.repeat(150);
  const { req, context } = request('PATCH', '42', { name });
  expect((await PATCH(req, context)).status).toBe(200);
  expect(mockRpc).toHaveBeenCalledWith('rename_organization', { p_id: 42, p_name: name, p_actor: actorId });
});

it.each(['   ', 'A'.repeat(201)])('(F023 AT2) rejects an invalid name before updating (case %#)', async (name) => {
  const { req, context } = request('PATCH', '42', { name });
  expect((await PATCH(req, context)).status).toBe(400);
  expect(mockRename).not.toHaveBeenCalled();
});

it.each(['PT409', '23505'])('(F023 AT2) reports a duplicate name as a conflict (%s)', async (code) => {
  mockRename.mockResolvedValue({ error: { code } });
  const { req, context } = request('PATCH', '42', { name: 'demo land trust' });
  const response = await PATCH(req, context);

  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: 'An organization with that name already exists.' });
});

it('(F023 AT2) returns 503 if the rename function is unavailable', async () => {
  mockRename.mockResolvedValue({ error: { code: 'PGRST202' } });
  const { req, context } = request('PATCH', '42', { name: 'Updated Trust' });
  expect((await PATCH(req, context)).status).toBe(503);
});

it('(F023 AT2) delegates removal to the guarded database function and returns its ID', async () => {
  const { req, context } = request('DELETE');
  const response = await DELETE(req, context);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ id: 42 });
  expect(mockRpc).toHaveBeenCalledWith('remove_unlinked_organization', { p_id: 42, p_actor: actorId });
  expect(mockFrom).not.toHaveBeenCalled();
});

it('(F023 AT2) reports a linked organization as a conflict', async () => {
  const message = 'This organization still has linked sites, administrators, certification types, or work parties.';
  mockRemoval({ error: { code: 'PT409', message } });
  const { req, context } = request('DELETE');
  const response = await DELETE(req, context);
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: message });
  expect(mockFrom).not.toHaveBeenCalled();
});

it('(F023 AT2) returns 404 when the organization disappears before a rename', async () => {
  mockRename.mockResolvedValue({ error: { code: 'PT404' } });
  const { req, context } = request('PATCH', '42', { name: 'Updated Trust' });
  expect((await PATCH(req, context)).status).toBe(404);
});

it('(F023 AT2) returns 404 when the organization disappears before removal', async () => {
  mockRemoval({ error: { code: 'PT404' } });
  const { req, context } = request('DELETE');
  expect((await DELETE(req, context)).status).toBe(404);
});

it.each(['PGRST202', '42883'])('(F023 AT2) returns 503 if the removal function is unavailable (%s)', async (code) => {
  mockRemoval({ error: { code, message: 'Undefined function' } });
  const { req, context } = request('DELETE');
  const response = await DELETE(req, context);

  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: 'Organization removal is unavailable on this server.' });
});

it('(F023 AT4) refuses direct writes by an approved admin without Super-User access', async () => {
  mockRpc.mockImplementation((name: string) => name === 'actor_is_super_user'
    ? { data: false, error: null }
    : { error: { code: 'PT403' } },
  );
  const edit = request('PATCH', '42', { name: 'Unauthorized rename' });
  const removal = request('DELETE');
  expect((await PATCH(edit.req, edit.context)).status).toBe(403);
  expect((await DELETE(removal.req, removal.context)).status).toBe(403);
  expect(mockFrom).not.toHaveBeenCalled();
});

it('(F023 AT4) returns 403, not 503, for removal when Super-User access cannot be checked', async () => {
  mockRpc.mockResolvedValue({ error: { code: 'PGRST202', message: 'Undefined function' } });
  const { req, context } = request('DELETE');
  expect((await DELETE(req, context)).status).toBe(403);
});

it.each([['steward', true], ['admin', false]])('(F023 AT4) refuses %s (approved: %s) before accessing the database', async (role, approved) => {
  signIn(role, approved);
  const detail = request('GET');
  const edit = request('PATCH', '42', { name: 'Unauthorized rename' });
  const removal = request('DELETE');
  expect((await GET(detail.req, detail.context)).status).toBe(403);
  expect((await PATCH(edit.req, edit.context)).status).toBe(403);
  expect((await DELETE(removal.req, removal.context)).status).toBe(403);
  expect(mockFrom).not.toHaveBeenCalled();
  expect(mockRpc).not.toHaveBeenCalled();
});
