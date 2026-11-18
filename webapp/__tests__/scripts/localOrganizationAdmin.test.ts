/** @jest-environment node */
import { createClient } from '@supabase/supabase-js';
import { requireLocalSupabaseUrl, seedLocalOrganizationAdmin } from '@/scripts/local_organization_admin';

jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn() }));

const getUserById = jest.fn();
const maybeSingle = jest.fn();
const upsert = jest.fn();
const equal = jest.fn(() => ({ maybeSingle }));
const select = jest.fn(() => ({ eq: equal }));
const from = jest.fn((table: string) => table === 'organizations' ? { select } : { upsert });
const administrator = { id: 'demo-admin', email: 'admin@example.com', app_metadata: { role: 'admin', authenticated: true } };
const input = { url: 'http://127.0.0.1:54321', serviceRoleKey: 'local-test-key', administratorId: administrator.id };
const organization = { id: 2, name: 'Riverlot 56 Natural Area Society' };

beforeEach(() => {
  jest.clearAllMocks();
  (createClient as jest.Mock).mockReturnValue({ auth: { admin: { getUserById } }, from });
  getUserById.mockResolvedValue({ data: { user: administrator }, error: null });
  maybeSingle.mockResolvedValue({ data: organization, error: null });
  upsert.mockResolvedValue({ error: null });
});

it('(9.0.6 AT1 local demo) links only the selected Riverlot organization to the approved demo admin', async () => {
  expect(await seedLocalOrganizationAdmin(input)).toEqual(organization);
  expect(getUserById).toHaveBeenCalledWith(administrator.id);
  expect(equal).toHaveBeenCalledWith('name', organization.name);
  expect(upsert).toHaveBeenCalledWith({ organization_id: 2, user_id: 'demo-admin', added_by: 'demo-admin' },
    { onConflict: 'organization_id,user_id', ignoreDuplicates: true });
});

it('(9.0.6 AT1 local demo) can repeat the seed without changing an existing link or its audit fields', async () => {
  const links = new Map<number, { user_id: string; added_by: string; added_at: string }>([
    [2, { user_id: 'demo-admin', added_by: 'original-grantor', added_at: '2026-11-01' }],
  ]);
  upsert.mockImplementation(async (row, options) => {
    expect(options.ignoreDuplicates).toBe(true);
    if (!links.has(row.organization_id)) links.set(row.organization_id, row);
    return { error: null };
  });
  await seedLocalOrganizationAdmin(input);
  await seedLocalOrganizationAdmin(input);
  expect([...links]).toEqual([[2, { user_id: 'demo-admin', added_by: 'original-grantor', added_at: '2026-11-01' }]]);
});

it.each([
  'https://project.supabase.co', 'http://localhost.example.com:54321', 'http://127.0.0.1.example.com',
  'http://localhost@project.supabase.co', 'http://user:password@localhost:54321', 'file:///tmp/database',
  'http://localhost:54321?target=remote', 'not-a-url', undefined,
])('(9.0.6 AT1 local demo) refuses a non-local or invalid target before creating a client: %s', async (url) => {
  await expect(seedLocalOrganizationAdmin({ ...input, url })).rejects.toThrow('local Supabase URL');
  expect(createClient).not.toHaveBeenCalled();
});

it.each(['http://localhost:54321', 'http://127.0.0.1:54321', 'http://[::1]:54321'])(
  '(9.0.6 AT1 local demo) accepts loopback URL %s', (url) => expect(() => requireLocalSupabaseUrl(url)).not.toThrow(),
);

it.each([
  null,
  { ...administrator, email: 'another-admin@example.test' },
  { ...administrator, app_metadata: { role: 'steward', authenticated: true } },
  { ...administrator, app_metadata: { role: 'admin', authenticated: false } },
  { ...administrator, app_metadata: {}, user_metadata: { role: 'admin', authenticated: true } },
])('(9.0.6 AT1 local demo) refuses an account that is not the approved demo admin: %j', async (user) => {
  getUserById.mockResolvedValue({ data: { user }, error: null });
  await expect(seedLocalOrganizationAdmin(input)).rejects.toThrow('approved admin@example.com');
  expect(from).not.toHaveBeenCalled();
});

it('(9.0.6 AT1 local demo) does not write a link after an account or organization read failure', async () => {
  getUserById.mockResolvedValueOnce({ data: null, error: { message: 'Auth offline' } });
  await expect(seedLocalOrganizationAdmin(input)).rejects.toThrow('account could not be read');
  maybeSingle.mockResolvedValueOnce({ data: null, error: null });
  await expect(seedLocalOrganizationAdmin(input)).rejects.toThrow('Riverlot demo organization is missing');
  expect(upsert).not.toHaveBeenCalled();
});

it('(9.0.6 AT1 local demo) reports a failed link write and refuses a missing local key', async () => {
  upsert.mockResolvedValueOnce({ error: { message: 'Write failed' } });
  await expect(seedLocalOrganizationAdmin(input)).rejects.toThrow('link could not be saved');
  await expect(seedLocalOrganizationAdmin({ ...input, serviceRoleKey: '' })).rejects.toThrow('local service-role key is required');
});
