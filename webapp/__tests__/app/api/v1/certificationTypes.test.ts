/** @jest-environment node */
const results: Record<string, jest.Mock> = {};
const calls: { table: string; operation: string; args: unknown[] }[] = [];
const mockGetUser = jest.fn();

function chain(table: string) {
  const operation = { name: 'select' };
  const proxy: unknown = new Proxy(() => undefined, {
    get: (_target, property: string) => {
      if (property === 'then') return (resolve: (value: unknown) => void) => resolve(results[`${table}.${operation.name}`]());
      return (...args: unknown[]) => {
        if (['insert', 'update'].includes(property)) operation.name = property;
        calls.push({ table, operation: property, args });
        if (property === 'single' || property === 'maybeSingle') {
          return Promise.resolve(results[`${table}.${operation.name}`]());
        }
        return proxy;
      };
    },
  });
  return proxy;
}

jest.mock('@/lib/api/v1/server/db', () => ({
  ...jest.requireActual('@/lib/api/v1/server/db'),
  db: () => ({ from: (table: string) => chain(table) }),
}));
jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: () => mockGetUser() } }),
}));

import { HttpError, type Caller } from '@/lib/api/v1/server/auth';
import { createCertificationType, editCertificationType, listCertificationTypes } from '@/lib/api/v1/server/certificationTypes';
import { GET, POST } from '@/app/api/v1/org/certification-types/route';

const admin: Caller = { userId: 'admin-one', email: null, isAdmin: true };
const steward: Caller = { userId: 'steward', email: null, isAdmin: false };
const row = { id: 4, organization_id: 1, name: 'Chainsaw Level 3', description: 'Tree felling', issuer: 'SAPAA', expiry_required: true };
const input = { organizationId: 1, name: 'Chainsaw Level 3', description: 'Tree felling', issuer: 'SAPAA' };
const on = (key: string, value: unknown) => { results[key] = jest.fn().mockReturnValue(value); };

beforeEach(() => {
  calls.length = 0;
  mockGetUser.mockReset();
  for (const key of Object.keys(results)) delete results[key];
});

it('(9.0.4 AT1) creates distinct types and lists them for the admin organization', async () => {
  const names = ['Chainsaw Level 1', 'Chainsaw Level 2', 'Chainsaw Level 3', 'Standard First Aid', 'ATV Operator'];
  on('organization_admins.select', { data: { organization_id: 1 }, error: null });
  on('certification_types.select', { data: [], error: null });
  for (const [index, name] of names.entries()) {
    on('certification_types.insert', { data: { ...row, id: index + 1, name }, error: null });
    expect(await createCertificationType(admin, { ...input, name })).toMatchObject({ id: index + 1, name });
  }
  on('organization_admins.select', {
    data: [{ organization_id: 1, organizations: { id: 1, name: 'Riverlot' } }], error: null,
  });
  on('certification_types.select', { data: names.map((name, index) => ({ ...row, id: index + 1, name })), error: null });
  const organizations = await listCertificationTypes(admin);
  expect(organizations[0].types.map((type) => type.name)).toEqual(names);
  expect(calls).toContainEqual({ table: 'certification_types', operation: 'in', args: ['organization_id', [1]] });
  expect(calls).toContainEqual({ table: 'organization_admins', operation: 'eq', args: ['user_id', 'admin-one'] });
});

it('(9.0.4 AT1) does not list types when the admin has no organization', async () => {
  on('organization_admins.select', { data: [], error: null });
  expect(await listCertificationTypes(admin)).toEqual([]);
  expect(calls.some((call) => call.table === 'certification_types')).toBe(false);
});

it('(9.0.4 AT1) reads certification types past the first 1000 rows', async () => {
  on('organization_admins.select', { data: [{ organization_id: 1, organizations: { id: 1, name: 'Riverlot' } }], error: null });
  results['certification_types.select'] = jest.fn()
    .mockReturnValueOnce({ data: Array.from({ length: 1000 }, (_, index) => ({ ...row, id: index + 1 })), error: null })
    .mockReturnValueOnce({ data: [{ ...row, id: 1001, name: 'Last type' }], error: null });
  const organizations = await listCertificationTypes(admin);
  expect(organizations[0].types).toHaveLength(1001);
  expect(organizations[0].types[1000].name).toBe('Last type');
  expect(calls).toContainEqual({ table: 'certification_types', operation: 'range', args: [1000, 1999] });
});

it('(9.0.4 AT1) rejects an incomplete certification type list if a later page fails', async () => {
  on('organization_admins.select', { data: [{ organization_id: 1, organizations: { id: 1, name: 'Riverlot' } }], error: null });
  results['certification_types.select'] = jest.fn()
    .mockReturnValueOnce({ data: Array.from({ length: 1000 }, () => row), error: null })
    .mockReturnValueOnce({ data: null, error: { message: 'Next page failed' } });
  await expect(listCertificationTypes(admin)).rejects.toThrow('Next page failed');
});

it('(9.0.4 AT1) accepts empty optional text but requires string values in the API body', async () => {
  on('organization_admins.select', { data: { organization_id: 1 }, error: null });
  on('certification_types.select', { data: [], error: null });
  on('certification_types.insert', { data: { ...row, description: '', issuer: '' }, error: null });
  expect(await createCertificationType(admin, { ...input, description: '', issuer: '' })).toMatchObject({ description: '', issuer: '' });
  await expect(createCertificationType(admin, { organizationId: 1, name: 'Test' })).rejects.toMatchObject({ status: 400 });
});

it('(9.0.4 AT1) does not return types from an organization the admin does not manage', async () => {
  on('organization_admins.select', {
    data: [{ organization_id: 1, organizations: { id: 1, name: 'Riverlot' } }], error: null,
  });
  on('certification_types.select', {
    data: [row, { ...row, id: 5, organization_id: 2, name: 'Other organization type' }], error: null,
  });
  expect(await listCertificationTypes(admin)).toEqual([{
    id: 1, name: 'Riverlot', types: [{ id: 4, organizationId: 1, name: 'Chainsaw Level 3', description: 'Tree felling', issuer: 'SAPAA', expiryRequired: true }],
  }]);
  expect(calls).toContainEqual({ table: 'certification_types', operation: 'in', args: ['organization_id', [1]] });
});

it('(9.0.4 AT2) saves the description and issuer of a type in the admin organization', async () => {
  on('organization_admins.select', { data: { organization_id: 1 }, error: null });
  on('certification_types.update', { data: { ...row, description: 'Updated', issuer: 'Training board' }, error: null });
  expect(await editCertificationType(admin, '4', { organizationId: 1, description: ' Updated ', issuer: 'Training board' }))
    .toMatchObject({ description: 'Updated', issuer: 'Training board' });
  expect(calls).toContainEqual({ table: 'certification_types', operation: 'eq', args: ['organization_id', 1] });
});

it('(9.0.4 AT2) does not update a type in another organization', async () => {
  on('organization_admins.select', { data: { organization_id: 1 }, error: null });
  on('certification_types.update', { data: null, error: null });
  await expect(editCertificationType(admin, '4', { organizationId: 1, description: 'Updated', issuer: 'SAPAA' }))
    .rejects.toMatchObject({ status: 404 });
});

it('(9.0.4 AT3) refuses a name that differs only in letter case before the insert', async () => {
  on('organization_admins.select', { data: { organization_id: 1 }, error: null });
  results['certification_types.select'] = jest.fn()
    .mockReturnValueOnce({ data: [], error: null })
    .mockReturnValueOnce({ data: [{ name: 'Chainsaw Level 3' }], error: null });
  on('certification_types.insert', { data: row, error: null });
  expect(await createCertificationType(admin, input)).toMatchObject({ name: 'Chainsaw Level 3' });
  await expect(createCertificationType(admin, { ...input, name: 'chainsaw level 3' }))
    .rejects.toMatchObject({ status: 409, message: 'This organization already has a certification type with that name.' });
  expect(results['certification_types.insert']).toHaveBeenCalledTimes(1);
  expect(calls).toContainEqual({ table: 'certification_types', operation: 'ilike', args: ['name', 'chainsaw level 3'] });
  expect(calls).toContainEqual({ table: 'certification_types', operation: 'eq', args: ['organization_id', 1] });
});

it('(9.0.4 AT3) escapes LIKE wildcards and ignores a wider match', async () => {
  on('organization_admins.select', { data: { organization_id: 1 }, error: null });
  on('certification_types.select', { data: [{ name: '100 percent safe' }], error: null });
  on('certification_types.insert', { data: { ...row, name: '100%_safe' }, error: null });
  expect(await createCertificationType(admin, { ...input, name: '100%_safe' })).toMatchObject({ name: '100%_safe' });
  expect(calls).toContainEqual({ table: 'certification_types', operation: 'ilike', args: ['name', '100\\%\\_safe'] });
});

it('(9.0.4 AT3) maps a unique-index conflict from a concurrent insert to 409', async () => {
  on('organization_admins.select', { data: { organization_id: 1 }, error: null });
  on('certification_types.select', { data: [], error: null });
  on('certification_types.insert', { data: null, error: { code: '23505', message: 'duplicate' } });
  await expect(createCertificationType(admin, input)).rejects.toMatchObject({ status: 409 });
});

it('(9.0.4 AT3) does not insert when the duplicate check fails', async () => {
  on('organization_admins.select', { data: { organization_id: 1 }, error: null });
  on('certification_types.select', { data: null, error: { message: 'lookup failed' } });
  on('certification_types.insert', { data: row, error: null });
  await expect(createCertificationType(admin, input)).rejects.toThrow('lookup failed');
  expect(results['certification_types.insert']).not.toHaveBeenCalled();
});

it('(9.0.4 AT3) allows a distinct name', async () => {
  on('organization_admins.select', { data: { organization_id: 1 }, error: null });
  on('certification_types.select', { data: [], error: null });
  on('certification_types.insert', { data: { ...row, name: 'Chainsaw Level 2' }, error: null });
  expect(await createCertificationType(admin, { ...input, name: 'Chainsaw Level 2' }))
    .toMatchObject({ name: 'Chainsaw Level 2' });
});

it('(9.0.4 AT1) returns and saves the expiry rule of a type', async () => {
  on('organization_admins.select', { data: { organization_id: 1 }, error: null });
  on('certification_types.select', { data: [], error: null });
  on('certification_types.insert', { data: { ...row, expiry_required: false }, error: null });
  expect(await createCertificationType(admin, { ...input, expiryRequired: false })).toMatchObject({ expiryRequired: false });
  expect(calls).toContainEqual({ table: 'certification_types', operation: 'insert', args: [expect.objectContaining({ expiry_required: false })] });
  on('certification_types.update', { data: row, error: null });
  expect(await editCertificationType(admin, '4', { organizationId: 1, description: '', issuer: '', expiryRequired: true }))
    .toMatchObject({ expiryRequired: true });
  expect(calls).toContainEqual({ table: 'certification_types', operation: 'update', args: [{ description: '', issuer: '', expiry_required: true }] });
  expect(calls).toContainEqual({ table: 'certification_types', operation: 'select', args: ['id, organization_id, name, description, issuer, expiry_required'] });
});

it('(9.0.4 AT1) refuses an expiry rule that is not true or false', async () => {
  await expect(createCertificationType(admin, { ...input, expiryRequired: 'yes' })).rejects.toMatchObject({ status: 400 });
  await expect(editCertificationType(admin, '4', { organizationId: 1, description: '', issuer: '', expiryRequired: 1 }))
    .rejects.toMatchObject({ status: 400 });
  expect(calls).toHaveLength(0);
});

it('(9.0.4 AT1) checks membership before it reads or writes certification types', async () => {
  on('organization_admins.select', { data: null, error: null });
  await expect(createCertificationType(admin, input)).rejects.toMatchObject({ status: 403 });
  await expect(editCertificationType(admin, '4', { organizationId: 1, description: '', issuer: '' }))
    .rejects.toMatchObject({ status: 403 });
  expect(calls.some((call) => call.table === 'certification_types')).toBe(false);
  expect(calls).toContainEqual({ table: 'organization_admins', operation: 'eq', args: ['organization_id', 1] });
});

it('(9.0.4 AT1) refuses non-admins before any database call', async () => {
  await expect(listCertificationTypes(steward)).rejects.toBeInstanceOf(HttpError);
  await expect(createCertificationType(steward, input)).rejects.toMatchObject({ status: 403 });
  await expect(editCertificationType(steward, '4', { organizationId: 1, description: '', issuer: '' }))
    .rejects.toMatchObject({ status: 403 });
  expect(calls).toHaveLength(0);
});

it('(9.0.4 AT1) refuses invalid input and a failed membership lookup', async () => {
  await expect(createCertificationType(admin, { ...input, name: '  ' })).rejects.toMatchObject({ status: 400 });
  await expect(createCertificationType(admin, { ...input, organizationId: -1 })).rejects.toMatchObject({ status: 400 });
  on('organization_admins.select', { data: null, error: { message: 'database unavailable' } });
  await expect(createCertificationType(admin, input)).rejects.toThrow('database unavailable');
  expect(calls.some((call) => call.table === 'certification_types')).toBe(false);
});

it.each([
  ['signed-out', null, 401],
  ['unapproved admin', { id: 'admin-one', app_metadata: { role: 'admin', authenticated: false } }, 403],
  ['approved steward', { id: 'steward', app_metadata: { role: 'steward', authenticated: true } }, 403],
  ['user-metadata admin', { id: 'steward', app_metadata: { authenticated: true }, user_metadata: { role: 'admin' } }, 403],
])('(9.0.4 AT1) refuses a %s at the route', async (_label, user, status) => {
  mockGetUser.mockResolvedValue({ data: { user }, error: null });
  const response = await GET(new Request('http://example.test/api/v1/org/certification-types'), undefined);
  expect(response.status).toBe(status);
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  expect(calls).toHaveLength(0);
});

it('(9.0.4 AT1) accepts an approved admin but refuses a write without membership', async () => {
  mockGetUser.mockResolvedValue({
    data: { user: { id: 'admin-one', app_metadata: { role: 'admin', authenticated: true } } }, error: null,
  });
  on('organization_admins.select', { data: null, error: null });
  const response = await POST(new Request('http://example.test/api/v1/org/certification-types', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input),
  }), undefined);
  expect(response.status).toBe(403);
  expect(calls.some((call) => call.table === 'certification_types')).toBe(false);
});
