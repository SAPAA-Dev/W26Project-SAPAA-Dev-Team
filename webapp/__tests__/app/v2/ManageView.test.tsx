import { render, screen } from '@testing-library/react';
import ManageView from '@/app/v2/_components/admin/ManageView';
import { evictCachedRead } from '@/app/v2/_lib/useApi';

let mockGroupsEnabled = false;
jest.mock('@/lib/membershipFeatures', () => ({ get GROUPS_ENABLED() { return mockGroupsEnabled; } }));

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  evictCachedRead('me');
  evictCachedRead('admin-inbox');
});

afterEach(() => jest.restoreAllMocks());

it('(#601 AT1) Manage requests only pending users and shows the count', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch')
    .mockRejectedValue(new Error('Unexpected request'))
    .mockResolvedValueOnce(json({ role: 'admin' }))
    .mockResolvedValueOnce(json({ pendingUsers: [{ id: 'pending' }] }));

  render(<ManageView />);
  expect(await screen.findByText('1 login waiting for approval')).toBeVisible();
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/v1/me', '/api/v1/admin/inbox?pendingOnly=1']);
});

it('(#601 AT1 failure) Manage makes no inbox request for a steward', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue(json({ role: 'steward' }));

  render(<ManageView />);
  expect(await screen.findByText('Only admins manage the organization')).toBeVisible();
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/v1/me']);
});

it.each([
  [false, 'Levels and custom fields'],
  [true, 'Levels, custom fields and groups'],
])('(#690 AT2) describes Membership settings with groups enabled=%s', async (enabled, description) => {
  mockGroupsEnabled = enabled;
  jest.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(json({ role: 'admin' }))
    .mockResolvedValueOnce(json({ pendingUsers: [{ id: 'pending' }] }));

  render(<ManageView />);
  await screen.findByText('1 login waiting for approval');
  expect(screen.getByRole('link', { name: `Membership settings ${description}` })).toHaveAttribute('href', '/v2/admin/membership');
});
