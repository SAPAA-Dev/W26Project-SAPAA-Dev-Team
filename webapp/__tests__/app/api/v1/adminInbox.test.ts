/** @jest-environment node */
import { GET } from '@/app/api/v1/admin/inbox/route';

const mockGetUser = jest.fn();
const mockListUsers = jest.fn();
const mockListReports = jest.fn();
const mockListSites = jest.fn();

jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: mockGetUser } }),
}));
jest.mock('@/lib/api/v1/server/db', () => ({
  db: () => ({ auth: { admin: { listUsers: mockListUsers } } }),
}));
jest.mock('@/lib/api/v1/server/reports', () => ({ listReports: (...args: unknown[]) => mockListReports(...args) }));
jest.mock('@/lib/api/v1/server/sites', () => ({ listSites: () => mockListSites() }));

const request = (query = '') => new Request(`http://localhost/api/v1/admin/inbox${query}`);
const pendingUsers = [
  { id: 'newer', email: 'member@example.test', createdAt: '2026-11-26T15:30:00Z' },
  { id: 'older', email: null, createdAt: '2026-11-25T15:30:00Z' },
];

beforeEach(() => {
  jest.resetAllMocks();
  mockGetUser.mockResolvedValue({
    data: { user: { id: 'admin', app_metadata: { role: 'admin', authenticated: true } } }, error: null,
  });
  mockListUsers.mockResolvedValue({
    data: { users: [
      { id: 'older', created_at: pendingUsers[1].createdAt, app_metadata: { authenticated: false } },
      { id: 'approved', app_metadata: { authenticated: true } },
      { id: 'rejected', app_metadata: { access_rejected: true } },
      { id: 'newer', email: pendingUsers[0].email, created_at: pendingUsers[0].createdAt, app_metadata: {} },
    ] },
    error: null,
  });
  mockListReports.mockResolvedValue([]);
  mockListSites.mockResolvedValue([]);
});

it('(#601 AT1) returns only pending users without reading reports or sites', async () => {
  const response = await GET(request('?pendingOnly=1'), undefined);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ pendingUsers });
  expect(mockListUsers).toHaveBeenCalledTimes(1);
  expect(mockListUsers).toHaveBeenCalledWith({ perPage: 1000 });
  expect(mockListReports).not.toHaveBeenCalled();
  expect(mockListSites).not.toHaveBeenCalled();
});

it('(#601 AT1) preserves the full inbox when the request has no option', async () => {
  const reports = Array.from({ length: 11 }, (_, id) => ({ id }));
  const overdue = { id: 1, status: 'overdue', daysSince: 100 };
  mockListReports.mockResolvedValue(reports);
  mockListSites.mockResolvedValue([{ id: 2, status: 'recent' }, overdue]);

  const response = await GET(request(), undefined);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ pendingUsers, recentReports: reports.slice(0, 10), overdueSites: [overdue] });
  expect(mockListReports).toHaveBeenCalledTimes(1);
  expect(mockListSites).toHaveBeenCalledTimes(1);
});

it.each([
  ['?pendingOnly=1'],
  [''],
])('(#601 AT1 failure) refuses a steward without reading any inbox data (%s)', async (query) => {
  mockGetUser.mockResolvedValue({
    data: { user: { id: 'steward', app_metadata: { role: 'steward', authenticated: true } } }, error: null,
  });
  const response = await GET(request(query), undefined);
  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: 'Only admins can view the inbox.' });
  expect(mockListUsers).not.toHaveBeenCalled();
  expect(mockListReports).not.toHaveBeenCalled();
  expect(mockListSites).not.toHaveBeenCalled();
});
