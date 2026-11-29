import { fireEvent, render, screen } from '@testing-library/react';
import AdminArchivedReports from '@/app/v2/_components/admin/AdminArchivedReports';
import { getArchivedSiteInspectionReports, restoreSiteInspectionReport, type ArchivedSiteInspectionReport } from '@/utils/supabase/reports';
import { invalidate } from '@/app/v2/_lib/useApi';
import { formatDate } from '@/lib/dates';

let mockIsAdmin = true;
jest.mock('@/utils/supabase/reports', () => ({
  getArchivedSiteInspectionReports: jest.fn(),
  getSiteInspectionReportDeleteImpact: jest.fn(),
  permanentlyDeleteSiteInspectionReport: jest.fn(),
  restoreSiteInspectionReport: jest.fn(),
}));
jest.mock('@/app/v2/_components/admin/shared', () => ({
  useIsAdmin: () => mockIsAdmin,
  toast: jest.fn(),
  refreshSite: jest.fn(),
  Confirm: () => null,
  ImpactList: () => null,
  errMsg: (error: Error) => error.message,
}));

const archivedAt = '2026-11-23T18:30:00.000Z';
const report: ArchivedSiteInspectionReport = {
  id: 41, inspectionNo: '2026-041', inspectionDate: '2026-11-20',
  createdAt: '2026-11-20T18:00:00.000Z', isActive: true, archivedAt,
  siteId: 7, siteName: 'Duck Lake', submitterId: 12, submitterName: 'Alex Steward',
  archiveNote: { reason: '<script>Duplicate report</script>\nKeep report 42.', authorName: 'Taylor Admin', archivedAt },
};

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('admin:archived-reports');
  mockIsAdmin = true;
  jest.mocked(getArchivedSiteInspectionReports).mockResolvedValue([report]);
});

it('(F019a AT2) reads the reason, author and time after remount and renders the reason as text', async () => {
  const page = render(<AdminArchivedReports />);
  fireEvent.click(screen.getByRole('button', { name: /Archived/ }));
  await screen.findByText('Reason for archive');
  page.unmount();
  invalidate('admin:archived-reports');

  const reloaded = render(<AdminArchivedReports />);
  fireEvent.click(screen.getByRole('button', { name: /Archived/ }));
  expect(await screen.findByText('Reason for archive')).toBeInTheDocument();
  expect(screen.getByText(/<script>Duplicate report<\/script>/)).toHaveTextContent('Keep report 42.');
  expect(screen.getByText(/Recorded by Taylor Admin/)).toHaveTextContent(formatDate(archivedAt, 'medium', { includeTime: true }));
  expect(reloaded.container.querySelector('script')).toBeNull();
  expect(getArchivedSiteInspectionReports).toHaveBeenCalledTimes(2);
});

it('(F019a AT2) does not show note details for an archive without a reason', async () => {
  jest.mocked(getArchivedSiteInspectionReports).mockResolvedValue([{ ...report, archiveNote: null }]);
  render(<AdminArchivedReports />);
  fireEvent.click(screen.getByRole('button', { name: /Archived/ }));
  await screen.findByText('Report 2026-041');
  expect(screen.queryByText('Reason for archive')).not.toBeInTheDocument();
  expect(screen.queryByText(/Recorded by/)).not.toBeInTheDocument();
});

it('(#679) names both report actions and shows why a deleted-site report cannot be restored', async () => {
  jest.mocked(getArchivedSiteInspectionReports).mockResolvedValue([
    report, { ...report, id: 42, inspectionNo: null, siteId: null, siteName: null, archiveNote: null },
  ]);
  render(<AdminArchivedReports />);
  fireEvent.click(screen.getByRole('button', { name: /Archived/ }));

  const restore = await screen.findByRole('button', { name: 'Restore Report 2026-041' });
  const blocked = screen.getByRole('button', { name: 'Restore Report #42' });
  const reason = 'Cannot restore this report because its site was deleted.';
  expect(restore).toBeEnabled();
  expect(blocked).toBeDisabled();
  expect(blocked).toHaveAccessibleDescription(reason);
  expect(screen.getByText(reason)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Delete for good, Report 2026-041' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Delete for good, Report #42' })).toBeEnabled();
  fireEvent.click(blocked);
  expect(restoreSiteInspectionReport).not.toHaveBeenCalled();
  fireEvent.click(restore);
  expect(restoreSiteInspectionReport).toHaveBeenCalledWith(41);
});

it('(F019a AT4) does not show archive controls or read notes for a steward', () => {
  mockIsAdmin = false;
  const page = render(<AdminArchivedReports />);
  expect(page.container).toBeEmptyDOMElement();
  expect(getArchivedSiteInspectionReports).not.toHaveBeenCalled();
});

it('(F019a AT4) shows a denied read without note details', async () => {
  jest.mocked(getArchivedSiteInspectionReports).mockRejectedValue(new Error('Only approved admins can manage reports.'));
  render(<AdminArchivedReports />);
  fireEvent.click(screen.getByRole('button', { name: /Archived/ }));
  expect(await screen.findByText('Only approved admins can manage reports.')).toBeInTheDocument();
  expect(screen.queryByText('Reason for archive')).not.toBeInTheDocument();
});
