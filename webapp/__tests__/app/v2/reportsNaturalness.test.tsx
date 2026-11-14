import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { Report } from '@/lib/api/v1/types';
import ReportsPage from '@/app/v2/reports/page';

const mockReports: Report[] = [
  {
    id: 23,
    inspectionNo: '2026-023',
    date: '2026-08-15',
    siteId: 5,
    siteSlug: 'Burtonsville Island NA',
    siteName: 'Burtonsville Island NA',
    submittedBy: null,
    stewardName: 'Pat',
    naturalness: { score: 4, label: '4 = Great' },
    isOwn: false,
    isActive: true,
  },
  {
    id: 24,
    inspectionNo: '2026-024',
    date: '2026-10-03',
    siteId: 6,
    siteSlug: 'Sheep Creek NA',
    siteName: 'Sheep Creek NA',
    submittedBy: null,
    stewardName: 'Sam',
    naturalness: { score: 4, label: 'Great' },
    isOwn: false,
    isActive: true,
  },
  {
    id: 25,
    inspectionNo: '2026-025',
    date: '2026-10-04',
    siteId: 7,
    siteSlug: 'No Score NA',
    siteName: 'No Score NA',
    submittedBy: null,
    stewardName: 'Lee',
    naturalness: null,
    isOwn: false,
    isActive: true,
  },
];

jest.mock('next/navigation', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
  usePathname: () => '/v2/reports',
  useSearchParams: () => new URLSearchParams('who=all'),
}));
jest.mock('@/app/v2/_lib/useApi', () => ({
  // The reports page reads one server page per request (#486); the search text arrives as `q`.
  useApi: (key: string | null) => {
    if (key?.startsWith('reports:page:')) {
      const q = new URLSearchParams(key.split(':').slice(3).join(':')).get('q')?.toLowerCase() ?? '';
      const items = mockReports.filter((report) => report.siteName.toLowerCase().includes(q));
      return { data: { items, page: 1, pageSize: 20, total: items.length }, loading: false };
    }
    return key === 'me' ? { data: { userId: 'me' } } : { data: undefined };
  },
  prefetch: jest.fn(),
  invalidate: jest.fn(),
}));
jest.mock('@/app/v2/_components/flows/drafts', () => ({ useDrafts: () => [] }));
jest.mock('@/app/v2/_components/admin/lazy', () => ({ AdminArchivedReports: () => null }));
jest.mock('@/app/v2/_components/flows/ui', () => {
  const actual = jest.requireActual('@/app/v2/_components/flows/ui');
  const React = jest.requireActual('react');
  return {
    ...actual,
    useUrlParam: (key: string, fallback = '') => React.useState(key === 'who' ? 'all' : fallback),
  };
});

const row = (siteName: RegExp) => screen.getByRole('link', { name: siteName });

it('(F012 AT1) shows the saved score for the Burtonsville Island and Sheep Creek reports in Reports > All', () => {
  render(<ReportsPage />);
  expect(within(row(/Burtonsville Island NA/)).getByTestId('naturalness-pill')).toHaveTextContent('4 = Great');
  expect(within(row(/Sheep Creek NA/)).getByTestId('naturalness-pill')).toHaveTextContent('Great');
});

it('(F012 AT1) shows no pill for a report with no valid score', () => {
  render(<ReportsPage />);
  expect(within(row(/No Score NA/)).queryByTestId('naturalness-pill')).toBeNull();
});

it('(F012 AT4) keeps the score on its report after a search filters the list', async () => {
  render(<ReportsPage />);
  fireEvent.change(screen.getByPlaceholderText('Search reports'), { target: { value: 'Sheep' } });

  // The search is sent after a short pause, so wait for the filtered page to arrive.
  await waitFor(() => expect(screen.queryByText('Burtonsville Island NA')).not.toBeInTheDocument());
  await screen.findByRole('link', { name: /Sheep Creek NA/ });
  expect(screen.queryByText('No Score NA')).not.toBeInTheDocument();
  expect(within(row(/Sheep Creek NA/)).getByTestId('naturalness-pill')).toHaveTextContent('Great');
});
