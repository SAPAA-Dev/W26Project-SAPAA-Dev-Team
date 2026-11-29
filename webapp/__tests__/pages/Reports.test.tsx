import React from 'react';
import { act, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import ReportsPage from '../../app/reports/page';
import { invalidate } from '@/app/v2/_lib/useApi';
import * as supabaseQueries from '@/utils/supabase/reports';

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

jest.mock('@/utils/supabase/reports', () => ({
  getAllSiteReportsPage: jest.fn(),
}));

jest.mock('next/image', () =>
  function MockImage(props: React.ComponentProps<'img'>) {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  }
);

jest.mock('@/components/ProtectedRoute', () =>
  function MockProtectedRoute({ children }: { children: React.ReactNode }) {
    return <div>{children}</div>;
  }
);

jest.mock('@/components/HeaderDropdown', () =>
  function MockUserNavBar() {
    return <div>UserNavBarMock</div>;
  }
);

const reports: supabaseQueries.SiteReportSummary[] = [
  {
    id: 11,
    inspectionNo: '2026-002',
    inspectionDate: '2026-09-12',
    createdAt: '2026-09-12T10:00:00.000Z',
    siteId: 5,
    siteName: 'Beaver Hills',
    siteArchived: false,
    siteInactive: false,
    submitterId: 42,
    submitterName: 'Jamie Rivera',
  },
  {
    id: 12,
    inspectionNo: '2026-001',
    inspectionDate: '2026-09-01',
    createdAt: '2026-09-01T10:00:00.000Z',
    siteId: 6,
    siteName: 'Duck Lake',
    siteArchived: true,
    siteInactive: false,
    submitterId: 43,
    submitterName: 'Robin Chen',
  },
  {
    id: 13,
    inspectionNo: null,
    inspectionDate: null,
    createdAt: '2026-08-01T10:00:00.000Z',
    siteId: null,
    siteName: null,
    siteArchived: false,
    siteInactive: false,
    submitterId: null,
    submitterName: null,
  },
];

function page(items = reports, number = 1, total = items.length) {
  return { items, page: number, pageSize: 20, total };
}

describe('ReportsPage', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    invalidate('reports:classic:');
    window.history.replaceState(null, '', '/reports');
    (supabaseQueries.getAllSiteReportsPage as jest.Mock).mockResolvedValue(page());
  });

  it('renders a loading state initially', () => {
    (supabaseQueries.getAllSiteReportsPage as jest.Mock).mockImplementation(
      () => new Promise(() => {})
    );

    render(<ReportsPage />);
    expect(screen.getByText(/Loading inspection reports/i)).toBeInTheDocument();
  });

  it('lists the page of reports with its site, number, date, and submitter', async () => {
    render(<ReportsPage />);

    const list = await screen.findByTestId('reports-list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('Page 1 of 1 · 3 reports')).toBeInTheDocument();

    // Active sites link to the report on the site detail page.
    expect(screen.getByTestId('report-site-link-11')).toHaveAttribute(
      'href',
      '/detail/Beaver%20Hills?report=11'
    );
    expect(screen.getByText(/2026-002/)).toBeInTheDocument();
    expect(screen.getByText(/Sep 12, 2026/)).toBeInTheDocument();

    const submitter = screen.getByTestId('report-submitter-11');
    expect(within(submitter).getByRole('link', { name: 'Jamie Rivera' })).toHaveAttribute(
      'href',
      '/people/42'
    );
  });

  it('lists reports of archived sites as plain text with an Archived badge, not links (2.0.4 AT3)', async () => {
    render(<ReportsPage />);

    await screen.findByTestId('reports-list');
    expect(screen.queryByTestId('report-site-link-12')).not.toBeInTheDocument();
    expect(screen.getByTestId('report-site-plain-12')).toHaveTextContent('Duck Lake');
    expect(screen.getByTestId('report-site-archived-12')).toHaveTextContent('Archived');
  });

  it('US 2.0.3: lists reports of deactivated sites as plain text with an Inactive badge, not links (M25)', async () => {
    (supabaseQueries.getAllSiteReportsPage as jest.Mock).mockResolvedValue(page([
      { ...reports[0], id: 14, siteName: 'Elk Island', siteInactive: true },
    ]));
    render(<ReportsPage />);

    await screen.findByTestId('reports-list');
    expect(screen.queryByTestId('report-site-link-14')).not.toBeInTheDocument();
    expect(screen.getByTestId('report-site-plain-14')).toHaveTextContent('Elk Island');
    expect(screen.getByTestId('report-site-inactive-14')).toHaveTextContent('Inactive');
  });

  it('lists reports of permanently deleted sites as Unknown site, not links (2.0.4 AT3)', async () => {
    render(<ReportsPage />);

    await screen.findByTestId('reports-list');
    expect(screen.queryByTestId('report-site-link-13')).not.toBeInTheDocument();
    expect(screen.getByTestId('report-site-plain-13')).toHaveTextContent('Unknown site');
    expect(screen.getByTestId('report-submitter-13')).toHaveTextContent('Unknown steward');
    // Falls back to the report id and created date when the report has neither.
    expect(screen.getByText(/Report #13/)).toBeInTheDocument();
  });

  it.each([
    ['duck', reports[1]],
    ['2026-002', reports[0]],
    ['jamie', reports[0]],
    ['no such report', null],
  ])('sends search %s to the server and shows the result (#374 AT2)', async (term, match) => {
    jest.mocked(supabaseQueries.getAllSiteReportsPage).mockResolvedValueOnce(page())
      .mockResolvedValueOnce(page(match ? [match] : []));
    const { rerender } = render(<ReportsPage />);
    await screen.findByTestId('reports-list');

    fireEvent.change(screen.getByTestId('reports-search'), { target: { value: term } });
    rerender(<ReportsPage />);
    await waitFor(() => expect(supabaseQueries.getAllSiteReportsPage).toHaveBeenLastCalledWith(
      new URLSearchParams({ q: term }).toString(),
    ));
    if (match) {
      expect(await screen.findByTestId(`report-row-${match.id}`)).toBeInTheDocument();
      expect(within(screen.getByTestId('reports-list')).getAllByRole('listitem')).toHaveLength(1);
    } else {
      expect(await screen.findByText('No reports match your filters.')).toBeInTheDocument();
    }
  });

  it('keeps the current rows and count until the filtered page arrives (#374 AT2)', async () => {
    const fetchPage = jest.mocked(supabaseQueries.getAllSiteReportsPage);
    let resolvePage!: (value: ReturnType<typeof page>) => void;
    fetchPage.mockResolvedValueOnce(page([reports[0]], 1, 21)).mockImplementationOnce(
      () => new Promise((resolve) => { resolvePage = resolve; }),
    );
    render(<ReportsPage />);
    await screen.findByText('Page 1 of 2 · 21 reports');

    fireEvent.change(screen.getByLabelText('Steward name'), { target: { value: 'Robin' } });
    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Page 1 of 2 · 21 reports · Updating reports/)).toBeInTheDocument();
    expect(screen.getByTestId('report-row-11')).toBeInTheDocument();
    const next = screen.getByRole('button', { name: 'Next' });
    expect(next).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(next);
    expect(new URLSearchParams(window.location.search).has('page')).toBe(false);

    await waitFor(() => expect(fetchPage).toHaveBeenLastCalledWith('steward=Robin'));
    expect(screen.getByTestId('report-row-11')).toBeInTheDocument();
    expect(screen.queryByText('Loading inspection reports…')).not.toBeInTheDocument();

    await act(async () => resolvePage(page([reports[1]])));
    expect(screen.getByTestId('report-row-12')).toBeInTheDocument();
    expect(screen.queryByTestId('report-row-11')).not.toBeInTheDocument();
    expect(screen.getByText('Page 1 of 1 · 1 report')).toBeInTheDocument();
    expect(screen.queryByText(/Updating reports/)).not.toBeInTheDocument();
  });

  it('uses Previous and Next to request the right page and stops at both ends (#374 AT1)', async () => {
    window.history.replaceState(null, '', '/reports?site=Duck&report=12');
    const fetchPage = jest.mocked(supabaseQueries.getAllSiteReportsPage);
    fetchPage.mockResolvedValueOnce(page([reports[0]], 1, 21)).mockResolvedValueOnce(page([reports[1]], 2, 21));
    render(<ReportsPage />);

    await screen.findByText('Page 1 of 2 · 21 reports');
    const previous = screen.getByRole('button', { name: 'Previous' });
    const next = screen.getByRole('button', { name: 'Next' });
    fireEvent.click(previous);
    expect(fetchPage).toHaveBeenCalledTimes(1);

    fireEvent.click(next);
    expect(new URLSearchParams(window.location.search).get('page')).toBe('2');
    await screen.findByText('Page 2 of 2 · 21 reports');
    expect(fetchPage).toHaveBeenLastCalledWith('site=Duck&page=2');
    fireEvent.click(next);
    expect(fetchPage).toHaveBeenCalledTimes(2);

    fireEvent.click(previous);
    expect(new URLSearchParams(window.location.search).has('page')).toBe(false);
    expect(new URLSearchParams(window.location.search).get('report')).toBe('12');
    expect(await screen.findByText('Page 1 of 2 · 21 reports')).toBeInTheDocument();
  });

  it('restores paging and filters on mount and resets the page without losing other parameters (#374 AT1, AT3)', async () => {
    window.history.replaceState(null, '', '/reports?page=2&site=Duck&steward=Chen&from=2026-09-01&to=2026-09-30&sort=oldest&report=12#reports');
    jest.mocked(supabaseQueries.getAllSiteReportsPage)
      .mockResolvedValueOnce(page([reports[1]], 2, 21)).mockResolvedValueOnce(page([reports[1]]));
    const { rerender } = render(<ReportsPage />);
    expect(await screen.findByText('Page 2 of 2 · 21 reports')).toBeInTheDocument();
    expect(screen.getByLabelText('Site name')).toHaveValue('Duck');
    expect(screen.getByLabelText('Steward name')).toHaveValue('Chen');
    expect(screen.getByLabelText('Inspection date from')).toHaveValue('2026-09-01');
    expect(screen.getByLabelText('Inspection date to')).toHaveValue('2026-09-30');
    const sort = screen.getByLabelText('Sort by inspection date');
    expect(sort).toHaveValue('oldest');
    expect(screen.getByRole('button', { name: 'Next' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'false');

    fireEvent.change(sort, { target: { value: 'newest' } });
    rerender(<ReportsPage />);
    expect(await screen.findByText('Page 1 of 1 · 1 report')).toBeInTheDocument();
    expect(new URLSearchParams(window.location.search).get('report')).toBe('12');
    expect(new URLSearchParams(window.location.search).has('page')).toBe(false);
    expect(window.location.hash).toBe('#reports');
  });

  it('shows an empty state when there are no reports', async () => {
    (supabaseQueries.getAllSiteReportsPage as jest.Mock).mockResolvedValue(page([]));

    render(<ReportsPage />);

    expect(
      await screen.findByText('No inspection reports recorded yet.')
    ).toBeInTheDocument();
  });

  it('shows an error state and retries on demand', async () => {
    (supabaseQueries.getAllSiteReportsPage as jest.Mock)
      .mockRejectedValueOnce(new Error('Reports query failed'))
      .mockResolvedValueOnce(page());

    render(<ReportsPage />);

    expect(await screen.findByText('Unable to Load Reports')).toBeInTheDocument();
    expect(screen.getByText('Reports query failed')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));

    await waitFor(() =>
      expect(supabaseQueries.getAllSiteReportsPage).toHaveBeenCalledTimes(2)
    );
    expect(await screen.findByTestId('reports-list')).toBeInTheDocument();
  });

  it('(#621) describes a broad search and loads reports after narrowing it', async () => {
    window.history.replaceState(null, '', '/reports?q=Robin');
    jest.mocked(supabaseQueries.getAllSiteReportsPage).mockResolvedValueOnce({ searchTooBroad: true });

    render(<ReportsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many people or sites match. Type more of the name.');
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search reports' }), { target: { value: 'Robin Chen' } });
    expect(await screen.findByTestId('reports-list')).toBeInTheDocument();
    expect(supabaseQueries.getAllSiteReportsPage).toHaveBeenLastCalledWith('q=Robin+Chen');
  });
});
