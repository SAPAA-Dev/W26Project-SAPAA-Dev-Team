import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReportDetailPage from '@/app/v2/reports/[id]/page';
import AdminReportActions from '@/app/v2/_components/admin/AdminReportActions';
import { openReportEditor } from '@/app/v2/_components/flows/EditReport';
import type { Report } from '@/lib/api/v1/types';

jest.mock('next/navigation', () => ({ useParams: () => ({ id: '42' }), useRouter: () => ({ back: jest.fn(), push: jest.fn() }), useSearchParams: () => new URLSearchParams(mockSearch) }));
jest.mock('@/app/v2/_components/flows/EditReport', () => ({
  ...jest.requireActual('@/app/v2/_components/flows/EditReport'),
  openReportEditor: jest.fn(),
}));
let mockRole = 'steward';
let mockIsOwn = false;
let mockSearch = '';
const mockReport = { id: 42, siteName: 'Northwest', siteSlug: 'Northwest', date: '2023-07-23' };
jest.mock('@/app/v2/_lib/useApi', () => ({ useApi: (key: string) => ({ data: key === 'me' ? { role: mockRole } : {
  ...mockReport,
  isOwn: mockIsOwn,
  answers: [{ section: 'Visit', question: 'Q1 Notes', value: '[Site](https://example.com/site)', comment: '[More](https://example.com/notes)' },
    { section: 'Visit', question: 'Q2 Other', value: '[Unsafe](javascript:bad)' }],
} }) }));
jest.mock('@/app/v2/_components/admin/lazy', () => ({
  AdminReportActions: jest.requireActual('@/app/v2/_components/admin/AdminReportActions').default,
}));
jest.mock('@/utils/admin-actions', () => ({ getAllUsers: jest.fn(), reassignReportOwner: jest.fn() }));
jest.mock('@/utils/supabase/reports', () => ({
  archiveSiteInspectionReport: jest.fn(),
  getSiteInspectionReportDeleteImpact: jest.fn(),
  setFormResponseActive: jest.fn(),
}));
jest.mock('@/app/v2/_components/admin/pdf', () => ({ PdfSheet: () => null }));
jest.mock('@/app/v2/_components/flows/ui', () => ({
  ...jest.requireActual('@/app/v2/_components/flows/ui'),
  Sheet: ({ open, title, children }: { open: boolean; title: string; children: React.ReactNode }) =>
    open ? <div role="dialog" aria-label={title}>{children}</div> : null,
}));
jest.mock('@/components/SirPdfExportButton', () => ({ __esModule: true, default: () => null }));
jest.mock('@/app/v2/_components/sites/PhotoHero', () => ({ __esModule: true, default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

beforeEach(() => {
  mockRole = 'steward';
  mockIsOwn = false;
  mockSearch = '';
  jest.mocked(openReportEditor).mockClear();
});

it.each([
  ['steward', true],
  ['admin', false],
] as const)('(#373 AT1, F52 AT1) opens the editor on every activation of the v2 report action for %s', async (role, isOwn) => {
  const user = userEvent.setup();
  mockRole = role;
  mockIsOwn = isOwn;
  render(<ReportDetailPage />);
  const editButton = screen.getByRole('button', { name: 'Edit report' });

  screen.getByRole('link', { name: 'View site page' }).focus();
  await user.tab();
  expect(editButton).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(openReportEditor).toHaveBeenCalledTimes(1);
  expect(openReportEditor).toHaveBeenLastCalledWith(expect.objectContaining(mockReport), '/v2/reports/42');
  await user.click(editButton);
  expect(openReportEditor).toHaveBeenCalledTimes(2);
  expect(openReportEditor).toHaveBeenLastCalledWith(expect.objectContaining(mockReport), '/v2/reports/42');
});

it('(#373 AT1, F52 AT1) reopens the admin editor and keeps the inactive report view as its return path', async () => {
  const user = userEvent.setup();
  mockRole = 'admin';
  mockSearch = 'includeInactive=1';
  render(<ReportDetailPage />);
  const manageButton = screen.getByRole('button', { name: /^Manage report/ });
  screen.getByRole('button', { name: 'Edit report' }).focus();
  await user.tab();
  expect(manageButton).toHaveFocus();
  await user.keyboard('{Enter}');

  const editButton = within(screen.getByRole('dialog')).getByRole('button', { name: 'Edit report' });
  expect(editButton).toHaveAccessibleDescription('Fix typos and wrong answers');
  await user.tab();
  expect(editButton).toHaveFocus();
  await user.keyboard('[Space]');
  expect(openReportEditor).toHaveBeenCalledTimes(1);
  expect(openReportEditor).toHaveBeenLastCalledWith(expect.objectContaining(mockReport), '/v2/reports/42?includeInactive=1');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await user.click(manageButton);
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Edit report' }));
  expect(openReportEditor).toHaveBeenCalledTimes(2);
});

it('(F52 AT1) returns to the site when the editor is opened from the site timeline', async () => {
  const user = userEvent.setup();
  mockRole = 'admin';
  render(<AdminReportActions report={mockReport as Report} />);

  await user.click(screen.getByRole('button', { name: /^Manage report/ }));
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Edit report' }));
  expect(openReportEditor).toHaveBeenCalledWith(mockReport, '/v2/sites/Northwest');
});

it('(#373 AT1, F52 AT1) hides both edit entry points from a steward who does not own the report', () => {
  render(<ReportDetailPage />);
  expect(screen.queryByRole('button', { name: 'Edit report' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^Manage report/ })).not.toBeInTheDocument();
});

it('(GL-08 AT1) renders report values and notes as safe external links and keeps internal site navigation', () => {
  render(<ReportDetailPage />);
  for (const [name, href] of [['Site', 'https://example.com/site'], ['More', 'https://example.com/notes']]) {
    const link = screen.getByRole('link', { name });
    expect(link).toHaveAttribute('href', href);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
  expect(screen.getByText('Unsafe')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Unsafe' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'View site page' })).toHaveAttribute('href', '/v2/sites/Northwest');
  expect(screen.getByRole('link', { name: 'View site page' })).not.toHaveAttribute('target');
});
