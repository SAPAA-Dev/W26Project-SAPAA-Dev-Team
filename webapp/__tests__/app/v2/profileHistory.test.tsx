import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { invalidate } from '@/app/v2/_lib/useApi';
import type { ActivityPointAward } from '@/lib/activityPoints';
import YouPage from '@/app/v2/me/page';

const mockKeys: (string | null)[] = [];
jest.mock('@/app/v2/_components/people/Certificates', () => ({ Certificates: ({ personId }: { personId?: number }) => <section data-testid="certificates" data-person={personId ?? 'mine'} /> }));
const mockHistoryRows = Array.from({ length: 22 }, (_, index) => ({
  id: 7 + index, siteId: 5 + index, siteSlug: `Park ${index + 1}`, siteName: `Park ${index + 1}`,
  siteArchived: false, siteInactive: false, canOpen: true, date: `2026-09-${30 - index}`,
}));
let mockProfileFailed = false;
let mockHasStaleProfile = false;
let mockLegacyProfile = false;
let mockActivityPoints = 25;
let mockPointsRecent: ActivityPointAward[] = [
  { key: 'sir-7', action: 'sir', siteId: 5, siteName: 'Park', points: 5, date: '2026-09-12', inspectionId: 7, inspectionNo: '2026-007' },
  { key: 'photo-3', action: 'photo', siteId: 5, siteName: 'Park', points: 2, date: '2026-09-11' },
];
let mockPerson: string | null = null;
let mockViewerRole = 'steward';
jest.mock('next/navigation', () => ({
  useRouter: () => ({ back: jest.fn() }),
  usePathname: () => '/v2/me',
  useSearchParams: () => new URLSearchParams(mockPerson === null ? {} : { person: mockPerson }),
}));
jest.mock('@/app/v2/me/MyMembership', () => ({ __esModule: true, default: () => null }));
jest.mock('@/app/v2/me/EditProfileSheet', () => ({ EditProfileSheet: ({ open, onSaved, onClose }: { open: boolean; onSaved: (value: { displayName: string }, done: boolean) => void; onClose: () => void }) => open ? <div role="dialog"><button onClick={() => onSaved({ displayName: 'Saved Owner' }, true)}>Save profile</button><button onClick={() => onSaved({ displayName: 'Partial Owner' }, false)}>Partial save</button><button onClick={onClose}>Close editor</button></div> : null }));
jest.mock('@/app/v2/_components/sites/PhotoHero', () => ({ __esModule: true, default: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
jest.mock('@/app/v2/_components/flows/ui', () => {
  const React = jest.requireActual('react');
  return {
    btn: { onPhoto: '', secondary: '' }, card: '', heroTitle: '', raised: '', tabBarPadding: {},
    useToast: () => React.useState(''),
    Toast: ({ message }: { message: string }) => <p role="status">{message}</p>,
    SectionTitle: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
    ErrorState: ({ title }: { title: string }) => <p role="alert">{title}</p>,
  };
});
jest.mock('@/app/v2/_lib/useApi', () => ({
  invalidate: jest.fn(),
  useApi: (key: string | null) => {
    mockKeys.push(key);
    const page = key?.startsWith('profile:history:') ? Number(key.split(':').at(-1)) : 1;
    const other = key === 'profile:42' || !!key?.startsWith('profile:history:42:');
    const total = other ? mockHistoryRows.length : 12;
    const items = mockHistoryRows.slice((page - 1) * 10, Math.min(page * 10, total));
    const history = { items, page, pageSize: 10, total };
    const profile = { profile: { id: 1, displayName: 'Owner', skills: ['Botany'], focusAreas: ['Wetlands'], socials: { email: 'owner@example.test', website: 'https://example.test' }, role: 'Steward' }, isOwner: true, history: mockLegacyProfile ? history.items.map(({ id, siteId, siteName, siteArchived, siteInactive, date }) => ({ id, siteId, siteName, siteArchived, siteInactive, inspectionDate: date })) : history.items, pagination: { page: 1, pageSize: 10, total: 12 }, stats: { inspectionCount: 12, distinctSiteCount: 1 } };
    return {
      data: key === 'me' ? { email: 'owner@example.test', role: mockViewerRole, person: { id: 1, name: 'Owner' }, stats: { reports: 12, sites: 1 }, assignedSiteIds: [5] }
        : key === 'profile:me' ? mockProfileFailed && !mockHasStaleProfile ? undefined : { ...profile, activityPoints: { total: mockActivityPoints, recent: mockPointsRecent } }
        : key === 'profile:42' ? { ...profile, profile: { ...profile.profile, id: 42, displayName: 'Other Steward' }, isOwner: false, pagination: { page: 1, pageSize: 10, total }, stats: { inspectionCount: total, distinctSiteCount: 1 } }
        : key?.startsWith('profile:history:') ? history : key === 'sites' ? [{ id: 5, name: 'Park', slug: 'Park', steward: { id: 1, name: 'Owner' }, status: 'recent', daysSince: 5 }] : key === 'reports' ? [{ id: 7, isOwn: true, date: '2026-09-12', siteId: 5, siteName: 'Park' }] : key ? [] : undefined,
      error: key === 'profile:me' && mockProfileFailed ? new Error('Unavailable') : null,
      loading: false, refetch: jest.fn(),
    };
  },
}));
beforeEach(() => {
  mockKeys.length = 0;
  mockProfileFailed = false;
  mockHasStaleProfile = false;
  mockLegacyProfile = false;
  mockPerson = null;
  mockViewerRole = 'steward';
  mockActivityPoints = 25;
  mockPointsRecent = [
    { key: 'sir-7', action: 'sir', siteId: 5, siteName: 'Park', points: 5, date: '2026-09-12', inspectionId: 7, inspectionNo: '2026-007' },
    { key: 'photo-3', action: 'photo', siteId: 5, siteName: 'Park', points: 2, date: '2026-09-11' },
  ];
});

it('(9.0.1 AT1) saves the display name through Edit profile and refreshes the membership details', () => {
  render(<YouPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Saved Owner');
  expect(invalidate).toHaveBeenCalledWith('my-person');
});

it('(9.0.6 AT1) shows the private certificate section on the owner profile', () => {
  render(<YouPage />);
  expect(screen.getByTestId('certificates')).toHaveAttribute('data-person', 'mine');
});

it('(9.0.6 AT1) hides another person’s certificates from a steward', () => {
  mockPerson = '42';
  render(<YouPage />);
  expect(screen.queryByTestId('certificates')).not.toBeInTheDocument();
});

it('(9.0.6 AT1) shows another person’s certificates to an admin', () => {
  mockPerson = '42';
  mockViewerRole = 'admin';
  render(<YouPage />);
  expect(screen.getByTestId('certificates')).toHaveAttribute('data-person', '42');
});

function expectHistoryPage(rows: typeof mockHistoryRows) {
  const history = within(screen.getByRole('heading', { name: 'Inspection history' }).closest('section')!);
  const links = within(history.getByRole('list')).getAllByRole('link');
  expect(links).toHaveLength(rows.length);
  rows.forEach((row, index) => {
    expect(within(links[index]).getByText(row.siteName)).toBeInTheDocument();
    expect(within(links[index]).getByText(`Sep ${row.date.slice(-2)}, 2026`)).toBeInTheDocument();
    expect(links[index]).toHaveAttribute('href', `/v2/reports/${row.id}`);
  });
}

it('shows every inspection with its site and date across both pages (1.0.3 AT1, #332)', () => {
  render(<YouPage />);
  expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
  expectHistoryPage(mockHistoryRows.slice(0, 10));
  expect(mockKeys).not.toContain('profile:history:me:1');
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(mockKeys).toContain('profile:history:me:2');
  expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
  expectHistoryPage(mockHistoryRows.slice(10, 12));
});

it('starts on page one when the profile changes (#424)', () => {
  mockPerson = '42';
  const { rerender } = render(<YouPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByText('Page 3 of 3')).toBeVisible();

  mockPerson = null;
  rerender(<YouPage />);
  expect(screen.getByText('Page 1 of 2')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  expect(mockKeys).not.toContain('profile:history:me:3');

  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByText('Page 2 of 2')).toBeVisible();
  mockKeys.length = 0;
  mockPerson = '42';
  rerender(<YouPage />);
  expect(screen.getByText('Page 1 of 3')).toBeVisible();
  expect(mockKeys).not.toContain('profile:history:42:2');
});

it('keeps every history row when the main profile read fails (1.0.3 AT1, #332)', () => {
  mockProfileFailed = true;
  render(<YouPage />);
  expect(mockKeys).toContain('profile:history:me:1');
  expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
  expectHistoryPage(mockHistoryRows.slice(0, 10));
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
  expectHistoryPage(mockHistoryRows.slice(10, 12));
});

it('uses the history endpoint for an older profile payload', () => {
  mockLegacyProfile = true;
  render(<YouPage />);
  expect(mockKeys).toContain('profile:history:me:1');
  expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
});

it('keeps editing and cache refresh working after reusing the history payload', () => {
  render(<YouPage />);
  expect(screen.getByText('Botany')).toBeVisible();
  expect(screen.getByRole('link', { name: /owner@example.test/ })).toHaveAttribute('href', 'mailto:owner@example.test');
  fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }));
  fireEvent.click(screen.getByRole('button', { name: 'Partial save' }));
  expect(screen.getByRole('dialog')).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Partial Owner' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Saved Owner' })).toBeVisible();
  expect(invalidate).toHaveBeenCalledWith('me');
  expect(invalidate).toHaveBeenCalledWith('profile');
  fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }));
  fireEvent.click(screen.getByRole('button', { name: 'Close editor' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('shows the activity points total and how each point was earned (1.0.5 AT3)', () => {
  render(<YouPage />);

  expect(screen.getByTestId('activity-points-total')).toHaveTextContent('25');
  const history = screen.getByRole('list', { name: 'Recent activity points' });
  expect(history).toHaveTextContent('Inspection report 2026-007');
  expect(history).toHaveTextContent('Park');
  expect(history).toHaveTextContent('+5');
  expect(history).toHaveTextContent('Photo uploaded');
  expect(history).toHaveTextContent('+2');
});

it.each([
  { acceptanceTest: 'AT1', total: 30, award: { key: 'sir-8', action: 'sir', siteId: 5, siteName: 'Park', points: 5, date: '2026-09-14', inspectionId: 8, inspectionNo: '2026-008' }, label: 'Inspection report 2026-008' },
  { acceptanceTest: 'AT2', total: 27, award: { key: 'photo-4', action: 'photo', siteId: 5, siteName: 'Park', points: 2, date: '2026-09-14' }, label: 'Photo uploaded' },
] satisfies Array<{ acceptanceTest: string; total: number; award: ActivityPointAward; label: string }>)(
  'shows the new total after the profile reload (1.0.5 $acceptanceTest)',
  ({ total, award, label }) => {
    const { rerender } = render(<YouPage />);
    expect(screen.getByTestId('activity-points-total')).toHaveTextContent('25');

    mockActivityPoints = total;
    mockPointsRecent = [award, ...mockPointsRecent];
    rerender(<YouPage />);

    expect(screen.getByTestId('activity-points-total')).toHaveTextContent(String(total));
    const recent = within(screen.getByRole('list', { name: 'Recent activity points' }));
    expect(recent.getAllByRole('listitem')[0]).toHaveTextContent(label);
  },
);

it('shows zero points and no awards when there is no activity (1.0.5 AT1, AT2 failure)', () => {
  mockActivityPoints = 0;
  mockPointsRecent = [];
  render(<YouPage />);

  expect(screen.getByTestId('activity-points-total')).toHaveTextContent('0');
  expect(screen.queryByTestId('activity-points-history')).not.toBeInTheDocument();
  expect(screen.getByText(/No points yet/)).toBeInTheDocument();
});

it('does not show stale activity points when the profile does not load (1.0.5 AT3 failure)', () => {
  mockProfileFailed = true;
  mockHasStaleProfile = true;
  render(<YouPage />);

  expect(screen.queryByTestId('activity-points')).not.toBeInTheDocument();
  expect(screen.queryByTestId('activity-points-history')).not.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Profile details did not load');
});
