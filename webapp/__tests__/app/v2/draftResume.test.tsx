import { act, render, screen, within } from '@testing-library/react';
import { writeDraft, type Draft } from '@/app/v2/_components/flows/drafts';
import SitesList from '@/app/v2/_components/sites/SitesList';
import { invalidate } from '@/app/v2/_lib/useApi';
import ReportsPage from '@/app/v2/reports/page';
import type { SiteSummary } from '@/lib/api/v1/types';

const sites: SiteSummary[] = [{
  id: 7, name: 'Pond Ridge', slug: 'Pond Ridge', county: null, isActive: true, lastInspection: null,
  daysSince: null, status: 'never', reportCount: 0, avgNaturalness: null, steward: null,
  areaType: null, hectares: null, center: null,
}];
const me = { userId: 'steward-1', role: 'steward', assignedSiteIds: [] };
const pages = [
  { route: '/v2/sites', Page: SitesList, heading: 'Unfinished inspection of Pond Ridge' },
  { route: '/v2/reports', Page: ReportsPage, heading: 'Drafts on this device' },
];
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const allowedFetch: typeof fetch = async (input) => {
  const url = String(input);
  if (url === '/api/v1/me') return json(me);
  if (url === '/api/v1/sites') return json(sites);
  if (url.startsWith('/api/v1/reports?')) return json({ items: [], total: 0, page: 1, pageSize: 20 });
  return json({ error: 'This fixture has no response for that route.' }, 404);
};

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => window.location.pathname,
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
jest.mock('@/app/v2/_components/sites/QueryBar', () => () => null);
jest.mock('@/app/v2/_components/admin/lazy', () => ({
  AdminPeopleCard: () => null,
  AdminSitesBar: () => null,
  AdminArchivedReports: () => null,
}));
const classicDraft = JSON.stringify({ version: 1, responses: { 12: 'Observed reeds' }, hasAccepted: true });
const originalObserver = globalThis.IntersectionObserver;

beforeEach(() => {
  localStorage.clear();
  invalidate('');
  jest.spyOn(globalThis, 'fetch').mockImplementation(allowedFetch);
});
afterEach(() => jest.restoreAllMocks());
beforeAll(() => {
  globalThis.IntersectionObserver = class {
    observe() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver;
});
afterAll(() => { globalThis.IntersectionObserver = originalObserver; });

it.each(pages)('(#680) offers to resume a saved classic draft from $route', async ({ route, Page, heading }) => {
  window.history.replaceState(null, '', route);
  localStorage.setItem('inspection-draft-steward-1-7', classicDraft);
  render(<Page />);

  const draft = within(await screen.findByRole('region', { name: heading }));
  expect(draft.getByText('Saved on this device')).toBeVisible();
  expect(draft.getByRole('link', { name: /Resume/ })).toHaveAttribute('href', '/v2/sites/Pond%20Ridge/inspect');
  expect(draft.queryByText('Observed reeds')).not.toBeInTheDocument();
});

it.each(pages)('(#680) leaves other logins and unavailable sites out of $route', async ({ route, Page, heading }) => {
  window.history.replaceState(null, '', route);
  const draft: Draft = {
    siteName: 'Pond Ridge', sectionIndex: 0, sectionCount: 2, answers: {}, accepted: true, updatedAt: Date.now(),
  };
  writeDraft('Pond Ridge', draft, me.userId);
  writeDraft('Closed Hill', { ...draft, siteName: 'Closed Hill' }, me.userId);
  writeDraft('Pond Ridge', { ...draft, siteName: 'Other account' }, 'other-steward');
  localStorage.setItem('inspection-draft-steward-1-8', classicDraft);
  render(<Page />);

  expect(await screen.findByRole('region', { name: heading })).toBeVisible();
  const links = screen.getAllByRole('link', { name: /Resume/ });
  expect(links).toHaveLength(1);
  expect(links[0]).toHaveAttribute('href', '/v2/sites/Pond%20Ridge/inspect');
  expect(screen.queryByText('Other account')).not.toBeInTheDocument();
  expect(screen.queryByText('Closed Hill')).not.toBeInTheDocument();
});

it.each(pages.flatMap((page) => ['me', 'sites'].map((key) => ({ ...page, key }))))(
  '(#680) clears $route drafts while $key revalidates or fails',
  async ({ route, Page, heading, key }) => {
    window.history.replaceState(null, '', route);
    localStorage.setItem('inspection-draft-steward-1-7', classicDraft);
    render(<Page />);
    expect(await screen.findByRole('region', { name: heading })).toBeVisible();

    let finish!: (response: Response) => void;
    const pending = new Promise<Response>((resolve) => { finish = resolve; });
    const fetchMock = jest.mocked(globalThis.fetch);
    const path = `/api/v1/${key}`;
    fetchMock.mockClear().mockImplementation((input, init) =>
      String(input) === path ? pending : allowedFetch(input, init));

    act(() => invalidate(key));
    expect(fetchMock).toHaveBeenCalledWith(path, expect.anything());
    expect(screen.queryByRole('region', { name: heading })).not.toBeInTheDocument();
    await act(async () => {
      finish(json({ error: 'Access denied.' }, 403));
      await pending;
    });
    expect(screen.queryByRole('region', { name: heading })).not.toBeInTheDocument();

    fetchMock.mockImplementation(allowedFetch);
    act(() => invalidate(key));
    expect(await screen.findByRole('region', { name: heading })).toBeVisible();
  },
);
