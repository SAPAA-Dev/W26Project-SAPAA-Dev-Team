/** @jest-environment node */
import { queueRpc, resetFake, rpcCalls } from '@/__mocks__/fakeDb';

const mockGetUser = jest.fn();
const mockFindSite = jest.fn();
jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: mockGetUser } }),
}));
jest.mock('@/lib/api/v1/server/db', () => ({ db: () => {
  const client = jest.requireActual('@/__mocks__/fakeDb').fakeDb();
  return { ...client, rpc: (name: string, args: unknown) => ({
    select: () => ({ single: () => client.rpc(name, args) }),
  }) };
} }));
jest.mock('@/lib/api/v1/server/sites', () => ({ findSite: (...args: unknown[]) => mockFindSite(...args) }));

import { PATCH } from '@/app/api/v1/sites/[slug]/assets/[id]/route';

const context = { params: Promise.resolve({ slug: 'Riverlot 56', id: '1' }) };
const request = (body: string) => new Request('http://localhost/api/v1/sites/Riverlot%2056/assets/1', {
  method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body,
});

beforeEach(() => {
  resetFake();
  mockGetUser.mockReset().mockResolvedValue({
    data: { user: { id: 'admin', app_metadata: { role: 'admin', authenticated: true } } }, error: null,
  });
  mockFindSite.mockReset().mockResolvedValue({ id: 7, namesite: 'Riverlot 56' });
});

describe('PATCH site asset (#365 AT1, AT4)', () => {
  it('(#365 AT1 AT4) saves an edit through the authenticated route', async () => {
    queueRpc('update_site_asset', { data: {
      id: 1, parent_asset_id: null, kind: 'gate', name: 'West gate', ownership: 'owned',
      lock_status: null, latitude: null, longitude: null, notes: '', created_at: '2026-11-02T00:00:00Z',
    } });
    const response = await PATCH(request('{"name":"West gate"}'), context);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: 1, name: 'West gate', parentId: null });
    expect(rpcCalls).toEqual([{ name: 'update_site_asset', args: {
      asset_site_id: 7, target_asset_id: 1, asset_patch: { name: 'West gate' },
    } }]);
  });

  it.each([
    [null, 401],
    [{ id: 'user', app_metadata: { role: 'admin', authenticated: false } }, 403],
    [{ id: 'user', app_metadata: { role: 'steward', authenticated: true } }, 403],
    [{ id: 'user', app_metadata: {}, user_metadata: { role: 'admin', authenticated: true } }, 403],
  ])('(#365 AT1 AT4) rejects a caller without an approved admin role %p', async (user, status) => {
    mockGetUser.mockResolvedValue({ data: { user }, error: null });
    expect((await PATCH(request('{"name":"Gate"}'), context)).status).toBe(status);
    expect(mockFindSite).not.toHaveBeenCalled();
    expect(rpcCalls).toHaveLength(0);
  });

  it('(#365 AT1 AT4) tells the caller to send a field when the patch is empty', async () => {
    const response = await PATCH(request('{}'), context);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Send at least one field to change.' });
    expect(rpcCalls).toHaveLength(0);
  });

  it('(#365 AT1 AT4) reports malformed JSON without writing', async () => {
    const response = await PATCH(request('{'), context);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'The body must be JSON.' });
    expect(rpcCalls).toHaveLength(0);
  });

  it('(#365 AT1 AT4) returns 404 for an asset outside the requested site', async () => {
    queueRpc('update_site_asset', { error: { code: 'PT404', message: 'Asset not found at this site.' } });
    const response = await PATCH(request('{"name":"Gate"}'), context);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Asset not found at this site.' });
  });

  it('(#365 AT1 AT4) returns a safe error after a database failure', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      queueRpc('update_site_asset', { error: { message: 'Database connection failed.' } });
      const response = await PATCH(request('{"name":"Gate"}'), context);
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: 'Something went wrong.' });
    } finally {
      log.mockRestore();
    }
  });
});
