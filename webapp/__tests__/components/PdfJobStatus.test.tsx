import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ExportsSheet } from '@/app/v2/_components/admin/pdf';
import PdfExportsDropdown from '@/components/PdfExportsDropdown';
import PdfJobWatcher from '@/components/PdfJobWatcher';

jest.mock('@/components/PdfExportModal', () => () => null);
jest.mock('@/utils/supabase/queries', () => ({ getFormResponsesBySiteAdmin: jest.fn() }));
jest.mock('@/app/v2/_lib/useApi', () => ({ useApi: () => ({ data: [] }) }));
jest.mock('@/app/v2/_components/admin/shared', () => ({ plural: (count: number) => `${count} sites`, toast: jest.fn() }));
jest.mock('@/app/v2/_components/flows/ui', () => ({
  btn: { secondary: '' },
  EmptyState: ({ title }: { title: string }) => <p>{title}</p>,
  Sheet: ({ children, open }: React.PropsWithChildren<{ open: boolean }>) => open ? <section>{children}</section> : null,
}));

let mockAuthChange: (event: string, session: { user: { id: string } } | null) => void;
const mockUnsubscribe = jest.fn();
jest.mock('@/utils/supabase/client', () => ({
  createClient: () => ({ auth: { onAuthStateChange: (callback: typeof mockAuthChange) => {
    mockAuthChange = callback;
    return { data: { subscription: { unsubscribe: mockUnsubscribe } } };
  } } }),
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
  mockUnsubscribe.mockClear();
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
  expect(screen.queryByText('Making')).not.toBeInTheDocument();
  await act(async () => { jest.advanceTimersByTime(9000); });
  expect(mockFetch).toHaveBeenCalledTimes(2);
  expect(mockFetch).toHaveBeenCalledWith('/api/pdf', { cache: 'no-store' });
});

it.each(['v2', 'classic'])('(7.0.6 AT1; #358) %s preserves a completed download', async (view) => {
  mockFetch.mockResolvedValueOnce(response([{ ...job, status: 'complete' }]))
    .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'complete', downloadUrl: 'https://example.test/local.pdf' }) });
  const open = jest.spyOn(window, 'open').mockImplementation(() => null);
  show(view);
  await flush();
  fireEvent.click(screen.getByRole('button', { name: /Download/ }));
  await flush();
  expect(mockFetch).toHaveBeenCalledWith('/api/pdf/status/job-1');
  expect(open).toHaveBeenCalledWith('https://example.test/local.pdf', '_blank', ...(view === 'v2' ? ['noopener'] : []));
  await act(async () => { jest.advanceTimersByTime(9000); });
  expect(mockFetch).toHaveBeenCalledTimes(2);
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

it('(7.0.6 AT1; #358) the watcher discovers completion through the server and downloads once', async () => {
  let reads = 0;
  mockFetch.mockImplementation(async (url: string) => url === '/api/pdf'
    ? response([{ ...job, status: reads++ === 0 ? 'processing' : 'complete' }])
    : { ok: true, json: async () => ({ downloadUrl: 'https://example.test/local.pdf' }) });
  const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const view = render(<PdfJobWatcher />);
  await flush();
  await act(async () => { jest.advanceTimersByTime(3000); });
  expect(click).toHaveBeenCalledTimes(1);
  await act(async () => { jest.advanceTimersByTime(3000); });
  expect(click).toHaveBeenCalledTimes(1);
  view.unmount();
  const requests = mockFetch.mock.calls.length;
  await act(async () => { jest.advanceTimersByTime(9000); });
  expect(mockFetch).toHaveBeenCalledTimes(requests);
});

it('(7.0.6 AT4; #358) the watcher does not download a failed job', async () => {
  mockFetch.mockResolvedValue(response([expired]));
  const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const view = render(<PdfJobWatcher />);
  await flush();
  expect(click).not.toHaveBeenCalled();
  expect(mockFetch).toHaveBeenCalledTimes(1);
  view.unmount();
  await act(async () => { jest.advanceTimersByTime(9000); });
  expect(mockFetch).toHaveBeenCalledTimes(1);
});

it('(7.0.6 AT1; #444) the watcher stops server polling after a 401', async () => {
  mockFetch.mockResolvedValue({ ok: false, status: 401 });
  render(<PdfJobWatcher />);
  await flush();
  await act(async () => { await jest.advanceTimersByTimeAsync(120000); });
  expect(mockFetch).toHaveBeenCalledTimes(1);
});

it.each([{ jobs: [] }, { jobs: [{ ...job, status: 'complete' }] }])('(7.0.6 AT1; #444) the watcher slows polling after one idle minute: %j', async ({ jobs }) => {
  mockFetch.mockResolvedValue(response(jobs));
  render(<PdfJobWatcher />);
  await flush();
  await act(async () => { await jest.advanceTimersByTimeAsync(60000); });
  expect(mockFetch).toHaveBeenCalledTimes(21);
  await act(async () => { await jest.advanceTimersByTimeAsync(29999); });
  expect(mockFetch).toHaveBeenCalledTimes(21);
  await act(async () => { await jest.advanceTimersByTimeAsync(1); });
  expect(mockFetch).toHaveBeenCalledTimes(22);
});

it('(7.0.6 AT1; #444) the watcher keeps fast polling for active work after the first minute', async () => {
  mockFetch.mockResolvedValue(response([job]));
  render(<PdfJobWatcher />);
  await flush();
  await act(async () => { await jest.advanceTimersByTimeAsync(69000); });
  expect(mockFetch).toHaveBeenCalledTimes(24);
});

it('(7.0.6 AT1; #444) the watcher resumes after sign-in and removes its auth subscription on unmount', async () => {
  mockFetch.mockResolvedValueOnce({ ok: false, status: 401 }).mockResolvedValue(response([]));
  const view = render(<PdfJobWatcher />);
  await flush();
  await act(async () => { mockAuthChange('SIGNED_IN', { user: { id: 'owner-1' } }); });
  expect(mockFetch).toHaveBeenCalledTimes(2);
  await act(async () => { await jest.advanceTimersByTimeAsync(3000); });
  expect(mockFetch).toHaveBeenCalledTimes(3);
  view.unmount();
  expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
  await act(async () => { await jest.advanceTimersByTimeAsync(30000); });
  expect(mockFetch).toHaveBeenCalledTimes(3);
});

it('(7.0.6 AT1, AT4; #444) sign-out stops the watcher and ignores an in-flight reply', async () => {
  let finish!: (value: unknown) => void;
  mockFetch.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
  const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  render(<PdfJobWatcher />);
  await act(async () => {
    mockAuthChange('SIGNED_OUT', null);
    finish(response([{ ...job, status: 'complete', created_at: new Date().toISOString() }]));
  });
  await act(async () => { await jest.advanceTimersByTimeAsync(120000); });
  expect(click).not.toHaveBeenCalled();
  expect(mockFetch).toHaveBeenCalledTimes(1);
});
