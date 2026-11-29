import { Suspense } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import SitePage from '@/app/v2/sites/[slug]/page';
import { invalidate } from '@/app/v2/_lib/useApi';
import type { SiteDetail } from '@/lib/api/v1/types';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ back: jest.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
jest.mock('@/app/detail/[namesite]/SitePriority', () => () => null);

const site: SiteDetail = {
  id: 7, slug: 'Fixture Marsh', name: 'Fixture Marsh', county: null, isActive: true,
  lastInspection: null, daysSince: null, status: 'never', reportCount: 0, avgNaturalness: null,
  steward: null, areaType: null, hectares: null, center: null, links: [], aboutArea: null, naturalnessTrend: [],
};
const sitePath = `/api/v1/sites/${encodeURIComponent(site.slug)}`;
const emptyPage = { items: [], page: 1, pageSize: 20, total: 0 };
const broadSearchMessage = 'Too many people or sites match. Type more of the name.';

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

async function renderReports(readReports: (params: URLSearchParams) => Response) {
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = new URL(String(input), window.location.origin);
    if (url.pathname === `${sitePath}/reports` && url.searchParams.get('paged') === '1') return readReports(url.searchParams);
    if (url.pathname === sitePath) return json(site);
    if (url.pathname === '/api/v1/me') return json({ role: 'steward' });
    return json([]);
  });

  const params = Promise.resolve({ slug: site.slug });
  await act(async () => {
    render(<Suspense fallback={null}><SitePage params={params} /></Suspense>);
  });
  return screen.findByRole('tabpanel', { name: 'Reports' });
}

beforeEach(() => {
  invalidate('');
  window.history.replaceState(null, '', '/v2/sites/Fixture%20Marsh?steward=Robin');
});

afterEach(() => jest.restoreAllMocks());

it('(#621) explains a broad filter in Site History and recovers after a narrower search', async () => {
  const readReports = jest.fn((params: URLSearchParams) => params.get('steward') === 'Robin'
    ? json({ error: broadSearchMessage }, 400)
    : json(emptyPage));
  const reports = within(await renderReports(readReports));

  expect(await reports.findByRole('alert')).toHaveTextContent(broadSearchMessage);
  fireEvent.change(reports.getByRole('searchbox', { name: 'Steward name' }), { target: { value: 'Robin Chen' } });
  expect(await reports.findByText('No reports match your filters.')).toBeInTheDocument();
  expect(readReports.mock.calls.at(-1)?.[0].get('steward')).toBe('Robin Chen');
});

it('(#621) still offers Retry for an ordinary Site History reports failure', async () => {
  const readReports = jest.fn(() => json(emptyPage)).mockReturnValueOnce(json({ error: 'Report query failed.' }, 503));
  const reports = within(await renderReports(readReports));

  expect(await reports.findByRole('alert')).toHaveTextContent('Reports didn’t load.');
  fireEvent.click(reports.getByRole('button', { name: 'Try again' }));
  expect(await reports.findByText('No reports match your filters.')).toBeInTheDocument();
  expect(readReports).toHaveBeenCalledTimes(2);
});
