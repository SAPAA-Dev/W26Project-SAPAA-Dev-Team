const mockGetUser = jest.fn();
const mockService = jest.fn();
const mockRpc = jest.fn();
const mockMaybeSingle = jest.fn();
const mockFrom = jest.fn();
const mockSelect = jest.fn();
const mockEqual = jest.fn();
const mockRevalidatePath = jest.fn();
const mockGetUserById = jest.fn();

jest.mock('next/cache', () => ({ revalidatePath: (path: string) => mockRevalidatePath(path) }));

jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: () => mockGetUser() } }),
  createServerSupabase: () => mockService(),
}));

import { getAdminAccessTerms, saveAccessTerms } from '@/utils/access-terms-actions';

const admin = { id: 'admin-id', app_metadata: { role: 'admin', authenticated: true } };
const active = {
  version: 3, term_one: 'First term', term_two: 'Second term',
  updated_by: 'previous-admin', created_at: '2026-11-06T12:00:00Z',
};

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUser.mockResolvedValue({ data: { user: admin }, error: null });
  mockMaybeSingle.mockResolvedValue({ data: active, error: null });
  mockEqual.mockReturnValue({ maybeSingle: mockMaybeSingle });
  mockSelect.mockReturnValue({ eq: mockEqual });
  mockFrom.mockReturnValue({ select: mockSelect });
  mockService.mockReturnValue({ from: mockFrom, rpc: mockRpc, auth: { admin: { getUserById: mockGetUserById } } });
  mockGetUserById.mockResolvedValue({
    data: { user: { id: 'previous-admin', email: 'previous@example.com', user_metadata: { full_name: 'Previous Admin' } } },
    error: null,
  });
  mockRpc.mockResolvedValue({ data: 4, error: null });
});

it('(5.0.8 AT1) returns both current terms to an approved admin', async () => {
  expect(await getAdminAccessTerms()).toEqual({
    version: 3, terms: ['First term', 'Second term'], updatedBy: 'Previous Admin', updatedAt: '2026-11-06T12:00:00Z',
  });
  expect(mockGetUserById).toHaveBeenCalledWith('previous-admin');
  expect(mockFrom).toHaveBeenCalledWith('access_terms');
  expect(mockEqual).toHaveBeenCalledWith('is_active', true);
});

it('(5.0.8 AT1) does not return an editor version when the active row is missing or broken', async () => {
  mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null })
    .mockResolvedValueOnce({ data: { ...active, version: 0 }, error: null });
  await expect(getAdminAccessTerms()).rejects.toThrow('not available');
  await expect(getAdminAccessTerms()).rejects.toThrow('not available');
});

it('(5.0.8 AT1) opens the initial version when it has no editor ID', async () => {
  mockMaybeSingle.mockResolvedValue({ data: { ...active, updated_by: null }, error: null });
  expect(await getAdminAccessTerms()).toMatchObject({ version: 3, updatedBy: null });
  expect(mockGetUserById).not.toHaveBeenCalled();
});

it('(5.0.8 AT6) shows the editor email when the account has no name', async () => {
  mockGetUserById.mockResolvedValue({ data: { user: { email: 'previous@example.com', user_metadata: {} } }, error: null });
  expect(await getAdminAccessTerms()).toMatchObject({ updatedBy: 'previous@example.com' });
});

it('(5.0.8 AT6) does not show the raw editor ID when the account lookup fails', async () => {
  mockGetUserById.mockResolvedValueOnce({ data: { user: null }, error: { status: 404, message: 'User not found' } })
    .mockRejectedValueOnce(new Error('Auth unavailable'));
  expect(await getAdminAccessTerms()).toMatchObject({ version: 3, updatedBy: 'Unknown administrator' });
  expect(await getAdminAccessTerms()).toMatchObject({ version: 3, updatedBy: 'Unknown administrator' });
});

it.each([['', 'second'], ['first', ' \n\t ']])('(5.0.8 AT2) rejects an empty term on the server', async (first, second) => {
  expect(await saveAccessTerms(3, [first, second])).toMatchObject({ success: false });
  expect(mockService).not.toHaveBeenCalled();
});

it('(5.0.8 AT3) publishes two terms with the version the admin read', async () => {
  expect(await saveAccessTerms(3, ['New first', 'New second'])).toEqual({ success: true, version: 4 });
  expect(mockRpc).toHaveBeenCalledWith('publish_access_terms', {
    expected_version: 3, new_term_one: 'New first', new_term_two: 'New second', editor_user_id: 'admin-id',
  });
});

it('(5.0.8 AT2) trims terms before publishing and accepts the length limit', async () => {
  const term = 'a'.repeat(20_000);
  expect(await saveAccessTerms(3, [` ${term} `, ' Second '])).toMatchObject({ success: true });
  expect(mockRpc).toHaveBeenCalledWith('publish_access_terms', expect.objectContaining({
    new_term_one: term, new_term_two: 'Second',
  }));
});

it.each([0, 1])('(5.0.8 AT2) refuses an overlong term at position %s before database access', async (position) => {
  const terms: [string, string] = ['First', 'Second'];
  terms[position] = 'a'.repeat(20_001);
  expect(await saveAccessTerms(3, terms)).toEqual({ success: false, error: 'Each access term must be 20000 characters or fewer.' });
  expect(mockService).not.toHaveBeenCalled();
});

it('(5.0.8 AT2) shows the length message when the database refuses an overlong term', async () => {
  mockRpc.mockResolvedValue({ data: null, error: { code: '22001', message: 'Each access term must be 20000 characters or fewer.' } });
  expect(await saveAccessTerms(3, ['First', 'Second'])).toEqual({
    success: false, error: 'Each access term must be 20000 characters or fewer.',
  });
  expect(mockRevalidatePath).not.toHaveBeenCalled();
});

it('(5.0.8 AT6) refreshes the editor page after a successful save', async () => {
  await saveAccessTerms(3, ['New first', 'New second']);
  expect(mockRevalidatePath).toHaveBeenCalledWith('/admin/access-terms');
});

it('(5.0.8 AT3) refuses an invalid version without making a database call', async () => {
  expect(await saveAccessTerms(0, ['First', 'Second'])).toMatchObject({ success: false, reloadRequired: true });
  expect(mockService).not.toHaveBeenCalled();
});

it('(5.0.8 AT6) records the authenticated admin and reads the stored update time', async () => {
  await saveAccessTerms(3, ['New first', 'New second']);
  expect(mockRpc.mock.calls[0][1].editor_user_id).toBe('admin-id');
  expect(await getAdminAccessTerms()).toMatchObject({ updatedBy: 'Previous Admin', updatedAt: '2026-11-06T12:00:00Z' });
});

it('(5.0.8 AT6) does not report a new audit record when publication fails', async () => {
  mockRpc.mockResolvedValue({ data: null, error: { message: 'Publish failed' } });
  expect(await saveAccessTerms(3, ['New first', 'New second'])).toMatchObject({ success: false });
  expect(await getAdminAccessTerms()).toMatchObject({ version: 3, updatedBy: 'Previous Admin', updatedAt: active.created_at });
  expect(mockRevalidatePath).not.toHaveBeenCalled();
});

it.each([
  ['no session', null],
  ['an unapproved admin', { id: 'x', app_metadata: { role: 'admin', authenticated: false } }],
  ['a steward', { id: 'x', app_metadata: { role: 'steward', authenticated: true } }],
  ['a role in user metadata', { id: 'x', app_metadata: { authenticated: true }, user_metadata: { role: 'admin' } }],
])('(5.0.8 AT7) refuses %s before reading or writing with the service role', async (_label, user) => {
  mockGetUser.mockResolvedValue({ data: { user }, error: null });
  await expect(getAdminAccessTerms()).rejects.toThrow('Only approved admins');
  await expect(saveAccessTerms(3, ['First', 'Second'])).rejects.toThrow('Only approved admins');
  expect(mockService).not.toHaveBeenCalled();
});

it('(5.0.8 AT7) refuses an admin session when user verification returns an error', async () => {
  mockGetUser.mockResolvedValue({ data: { user: admin }, error: { message: 'verification failed' } });
  await expect(getAdminAccessTerms()).rejects.toThrow('Only approved admins');
  await expect(saveAccessTerms(3, ['First', 'Second'])).rejects.toThrow('Only approved admins');
  expect(mockService).not.toHaveBeenCalled();
});

it('(5.0.8 AT8) reports a concurrent edit and requires a reload', async () => {
  mockRpc.mockResolvedValue({ data: null, error: { code: '40001', message: 'version changed' } });
  expect(await saveAccessTerms(3, ['First', 'Second'])).toEqual({
    success: false, error: 'The terms changed. Reload this page before saving.', reloadRequired: true,
  });
});

it('(5.0.8 AT8) does not claim failure when the database result is uncertain', async () => {
  mockRpc.mockResolvedValue({ data: null, error: { code: '', message: 'connection lost' } });
  expect(await saveAccessTerms(3, ['First', 'Second'])).toEqual({
    success: false, error: 'The save could not be confirmed. Reload this page.', reloadRequired: true,
  });
});

it('(5.0.8 AT8) does not claim success if the saved version ID is not returned', async () => {
  mockRpc.mockResolvedValue({ data: null, error: null });
  expect(await saveAccessTerms(3, ['First', 'Second'])).toEqual({
    success: false, error: 'The save could not be confirmed. Reload this page.', reloadRequired: true,
  });
});
