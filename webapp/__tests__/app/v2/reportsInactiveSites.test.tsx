import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import ReportsPage from '@/app/v2/reports/page';

let mockRole = 'admin';
let mockSearch = 'who=all';
let mockItems: unknown[] = [];
const mockKeys: string[] = [];

jest.mock('next/navigation', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
  usePathname: () => '/v2/reports',
  useSearchParams: () => new URLSearchParams(mockSearch),
}));
jest.mock('@/app/v2/_lib/useApi', () => ({
  useApi: (key: string | null) => {
    if (key?.startsWith('reports:page:')) {
      mockKeys.push(key);
      return { data: { items: mockItems, page: 1, pageSize: 20, total: mockItems.length }, loading: false };
    }
    return key === 'me' ? { data: { userId: 'me', role: mockRole } } : { data: undefined };
  },
  prefetch: jest.fn(),
  invalidate: jest.fn(),
}));
jest.mock('@/app/v2/_components/flows/drafts', () => ({ useDrafts: () => [] }));
jest.mock('@/app/v2/_components/admin/lazy', () => ({ AdminArchivedReports: () => null }));

const checkbox = () => screen.queryByRole('checkbox', { name: 'Include reports on inactive sites' });

beforeEach(() => {
  mockRole = 'admin';
  mockSearch = 'who=all';
  mockItems = [];
  mockKeys.length = 0;
  window.history.replaceState(null, '', '/v2/reports?who=all');
});

it('(#524 AT1 success) lets an admin add reports on inactive sites to Reports > All', () => {
  render(<ReportsPage />);
  expect(mockKeys.at(-1)).not.toContain('inactiveSites');

  fireEvent.click(checkbox()!);

  expect(checkbox()).toBeChecked();
  expect(window.location.search).toContain('inactiveSites=1');
  expect(mockKeys.at(-1)).toContain('inactiveSites=1');
});

it('(#524 AT1 success) opens checked from the Admin Dashboard link', () => {
  mockSearch = 'who=all&inactiveSites=1';
  render(<ReportsPage />);
  expect(checkbox()).toBeChecked();
  expect(mockKeys.at(-1)).toContain('inactiveSites=1');
});

// The server ignores the flag for a non-admin; see reportList.test.ts.
it('(#524 AT1 failure) shows no inactive-site option to a steward', () => {
  mockRole = 'steward';
  mockSearch = 'who=all&inactiveSites=1';
  render(<ReportsPage />);
  expect(checkbox()).not.toBeInTheDocument();
});

it('(#524 AT1 failure) shows no inactive-site option on Yours and sends no flag', () => {
  mockSearch = 'inactiveSites=1';
  render(<ReportsPage />);
  expect(checkbox()).not.toBeInTheDocument();
  expect(mockKeys.at(-1)).not.toContain('inactiveSites');
});

it('(#524 AT1 failure) Clear filters also unticks Include reports on inactive sites', () => {
  mockSearch = 'who=all&inactiveSites=1&from=2026-10-01';
  window.history.replaceState(null, '', `/v2/reports?${mockSearch}`);
  render(<ReportsPage />);
  expect(checkbox()).toBeChecked();

  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

  expect(checkbox()).not.toBeChecked();
  expect(window.location.search).toBe('?who=all');
  expect(mockKeys.at(-1)).not.toContain('inactiveSites');
});

it('(#524 AT1 success) offers Clear filters when only Include reports on inactive sites is ticked', () => {
  mockSearch = 'who=all&inactiveSites=1';
  window.history.replaceState(null, '', `/v2/reports?${mockSearch}`);
  render(<ReportsPage />);

  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

  expect(checkbox()).not.toBeChecked();
  expect(window.location.search).toBe('?who=all');
});

it('(#524 AT1 success) marks a row whose site is inactive', () => {
  const row = { id: 1, inspectionNo: 'R-1', date: '2026-10-01', siteId: 1, siteSlug: 'A', submittedBy: null, stewardName: null, naturalness: null, isOwn: false };
  mockSearch = 'who=all&inactiveSites=1';
  mockItems = [{ ...row, siteName: 'Old Site', siteInactive: true }, { ...row, id: 2, siteName: 'Open Site' }];
  render(<ReportsPage />);
  expect(screen.getByRole('link', { name: /Old Site/ })).toHaveTextContent('Inactive site');
  expect(screen.getByRole('link', { name: /Open Site/ })).not.toHaveTextContent('Inactive site');
});
