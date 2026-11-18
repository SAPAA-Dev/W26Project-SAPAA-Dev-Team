import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReportDetailPage from '@/app/v2/reports/[id]/page';
import { EditReportSheet } from '@/app/v2/_components/flows/EditReport';

jest.mock('next/navigation', () => ({ useParams: () => ({ id: '42' }), useRouter: () => ({ back: jest.fn(), push: jest.fn() }), useSearchParams: () => new URLSearchParams() }));
let mockRole = 'steward';
let mockIsOwn = false;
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
jest.mock('@/app/v2/_components/flows/EditReport', () => ({ EditReportSheet: jest.fn(() => null) }));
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
  jest.mocked(EditReportSheet).mockClear();
});

function expectEditorToOpen() {
  expect(jest.mocked(EditReportSheet).mock.calls.map(([props]) => props)).toContainEqual(
    expect.objectContaining({ open: true, report: expect.objectContaining(mockReport) }),
  );
}

it.each([
  ['steward', true],
  ['admin', false],
] as const)('(#373 AT1) opens the report editor from the V2 report page as %s', async (role, isOwn) => {
  const user = userEvent.setup();
  mockRole = role;
  mockIsOwn = isOwn;
  render(<ReportDetailPage />);
  const editButton = screen.getByRole('button', { name: 'Edit report' });
  expect(editButton).toHaveTextContent(/^Edit report$/);

  screen.getByRole('link', { name: 'View site page' }).focus();
  await user.tab();
  expect(editButton).toHaveFocus();
  await user.keyboard('{Enter}');
  expectEditorToOpen();
});

it('(#373 AT1) opens the report editor from the V2 admin menu', async () => {
  const user = userEvent.setup();
  mockRole = 'admin';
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
  await user.keyboard(' ');
  expectEditorToOpen();
});

it('(#373 AT1) hides both edit entry points on the V2 report page from a steward who does not own the report', () => {
  render(<ReportDetailPage />);
  expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^Manage report/ })).not.toBeInTheDocument();
  expect(jest.mocked(EditReportSheet).mock.calls.map(([props]) => props.open)).toEqual([false]);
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
