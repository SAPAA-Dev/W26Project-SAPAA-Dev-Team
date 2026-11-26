import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ManageView from '@/app/v2/_components/admin/ManageView';
import Dashboard from '@/app/admin/dashboard/page';

// #531 (F024): the US 3.0.3 export moved from the classic Admin Dashboard to System settings in Manage.
let mockMe: { role: string } | undefined;
jest.mock('@/app/v2/_lib/useApi', () => ({
  useApi: (key: string | null) => ({
    data: key === 'me' ? mockMe : key === 'admin-inbox' ? { pendingUsers: [] } : undefined,
    error: null,
    refetch: jest.fn(),
  }),
}));
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }), usePathname: () => '/admin/dashboard' }));
jest.mock('next/image', () => function MockImage(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element -- test mock of next/image
  return <img src={String(props.src)} alt={props.alt} />;
});
jest.mock('@/app/admin/AdminNavBar', () => function MockAdminNavBar() {
  return <nav />;
});
jest.mock('@/components/ProtectedRoute', () => function MockProtectedRoute({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
});
jest.mock('@/app/admin/dashboard/ActiveSirSummary', () => function MockSummary() {
  return <section aria-label="Active SIR Summary" />;
});

beforeEach(() => {
  mockMe = { role: 'admin' };
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 202, json: async () => ({ items: [], jobId: 'job-1' }) } as Response);
});

it('(#531 AT2) the classic Dashboard no longer shows Export all files', async () => {
  render(<Dashboard />);
  expect(await screen.findByRole('region', { name: 'Active SIR Summary' })).toBeInTheDocument();
  expect(screen.queryByTestId('export-all-files')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Export all files' })).not.toBeInTheDocument();
});

it('(#531 AT1) an admin starts the same export from System settings in Manage', async () => {
  render(<ManageView />);
  expect(screen.getByRole('heading', { name: 'System settings' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Export all files' }));
  await waitFor(() => expect(global.fetch).toHaveBeenCalledWith('/api/export', { method: 'POST' }));
});

it.each([
  ['a steward', { role: 'steward' }],
  ['a user whose role is still loading', undefined],
])('(#531 AT3) System settings shows no export to %s', (_name, me) => {
  mockMe = me;
  render(<ManageView />);
  expect(screen.queryByRole('heading', { name: 'System settings' })).not.toBeInTheDocument();
  expect(screen.queryByTestId('export-all-files')).not.toBeInTheDocument();
});
