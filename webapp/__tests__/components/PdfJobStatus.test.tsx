import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { ExportsSheet } from '@/app/v2/_components/admin/pdf';
import PdfExportsDropdown from '@/components/PdfExportsDropdown';

jest.mock('@/components/PdfExportModal', () => () => null);
jest.mock('@/utils/supabase/queries', () => ({ getFormResponsesBySiteAdmin: jest.fn() }));
jest.mock('@/app/v2/_lib/useApi', () => ({ useApi: () => ({ data: [] }) }));
jest.mock('@/app/v2/_components/admin/shared', () => ({ plural: (count: number) => `${count} sites`, toast: jest.fn() }));
jest.mock('@/app/v2/_components/flows/ui', () => ({
  btn: { secondary: '' },
  EmptyState: ({ title }: { title: string }) => <p>{title}</p>,
  Sheet: ({ children, open }: React.PropsWithChildren<{ open: boolean }>) => open ? <section>{children}</section> : null,
}));

const originalFetch = global.fetch;
const mockFetch = jest.fn();
const job = { id: 'job-1', mode: 'multi-site', status: 'processing', created_at: '2026-11-01T12:00:00Z', error: null, request_payload: { siteNames: ['Local site'] } };
const expired = { ...job, status: 'failed', error: 'The export did not finish within 5 minutes. Start a new export.' };
const response = (jobs: unknown[]) => ({ ok: true, json: async () => ({ jobs }) });
const flush = () => act(async () => { await Promise.resolve(); });

beforeEach(() => {
  jest.useFakeTimers();
  mockFetch.mockReset();
  global.fetch = mockFetch;
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  global.fetch = originalFetch;
});

function show(view: string) {
  return render(view === 'v2' ? <ExportsSheet open onClose={jest.fn()} /> : <PdfExportsDropdown onClose={jest.fn()} />);
}

it.each(['v2', 'classic'])('(7.0.6 AT1, AT4; #358) %s shows a recovered failure and stops its job polling', async (view) => {
  mockFetch.mockResolvedValueOnce(response([job])).mockResolvedValueOnce(response([expired]));
  show(view);
  await flush();
  expect(screen.getByText(view === 'v2' ? 'Making' : 'Processing…')).toBeInTheDocument();
  await act(async () => { jest.advanceTimersByTime(3000); });
  expect(screen.getByText(expired.error)).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Open PDF/ })).not.toBeInTheDocument();
  expect(screen.queryByText('Making')).not.toBeInTheDocument();
  await act(async () => { jest.advanceTimersByTime(9000); });
  expect(mockFetch).toHaveBeenCalledTimes(2);
  expect(mockFetch).toHaveBeenCalledWith('/api/pdf', { cache: 'no-store' });
});

it.each(['v2', 'classic'])('(F004 #473 AT1, AT2, AT3) %s offers a secure new-tab link for a completed job', async (view) => {
  mockFetch.mockResolvedValueOnce(response([{ ...job, status: 'complete' }]));
  const open = jest.spyOn(window, 'open').mockImplementation(() => null);
  show(view);
  await flush();
  const link = screen.getByRole('link', { name: 'Open PDF (opens in a new tab)' });
  expect(link).toHaveAttribute('href', '/api/pdf/status/job-1?open=1');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  link.focus();
  expect(link).toHaveFocus();
  expect(open).not.toHaveBeenCalled();
  await act(async () => { jest.advanceTimersByTime(9000); });
  expect(mockFetch).toHaveBeenCalledTimes(1);
});

it.each(['v2', 'classic'])('(7.0.6 AT4; #358) %s distinguishes a network failure from an empty job list', async (view) => {
  mockFetch.mockRejectedValue(new Error('No network'));
  show(view);
  await flush();
  expect(screen.getByRole('alert')).toHaveTextContent(/Exports/);
  expect(screen.queryByText('No exports yet')).not.toBeInTheDocument();
  await act(async () => { jest.advanceTimersByTime(9000); });
  expect(mockFetch).toHaveBeenCalledTimes(1);
});
