import { fireEvent, render, screen, within } from '@testing-library/react';
import AdminSitesBar from '@/app/v2/_components/admin/AdminSitesBar';
import { getSiteDeleteImpact, permanentlyDeleteSite } from '@/utils/supabase/sites';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/app/v2/_lib/useApi', () => ({
  useApi: (key: string) => ({ data: key === 'me' ? { role: 'admin' } : [] }),
}));
jest.mock('@/app/v2/_components/admin/SiteSheet', () => ({
  SiteSheet: () => null,
  useArchivedSites: () => ({
    data: [{ id: 27, namesite: 'Duck Lake', archived_at: '2026-10-08T20:00:00.000Z' }],
  }),
}));
jest.mock('@/app/v2/_components/admin/pdf', () => ({ PdfSheet: () => null, ExportsSheet: () => null }));
jest.mock('@/app/v2/_components/admin/KmlImportSheet', () => () => null);
jest.mock('@/utils/supabase/sites', () => ({
  getSiteDeleteImpact: jest.fn(),
  permanentlyDeleteSite: jest.fn(),
}));

const impact = {
  siteId: 27,
  siteName: 'Duck Lake',
  inspectionCount: 8,
  answerCount: 9,
  attachmentCount: 1,
  homepageImageCount: 2,
  siteStewardCount: 1,
  gpxTrackCount: 2,
  sitePageFieldCount: 3,
  siteAssetCount: 4,
  workOrderCount: 5,
  siteConditionCount: 6,
  workOrderTimeEntryCount: 7,
  workOrderAssignmentCount: 8,
  workPartyCount: 9,
  workPartyRoleCount: 10,
  workPartyRoleCertificateCount: 11,
  workPartyRoleSignupCount: 12,
  conditionPhotoCount: 13,
};

function openDeleteDialog() {
  render(<AdminSitesBar />);
  fireEvent.click(screen.getByRole('button', { name: 'Archived sites, 1' }));
  fireEvent.click(within(screen.getByRole('dialog', { name: 'Archived sites' }))
    .getByRole('button', { name: 'Delete for good' }));
  return within(screen.getByRole('dialog', { name: 'Delete Duck Lake for good?' }));
}

describe('v2 archived site deletion (US 2.0.4)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows all cascade counts before enabling the delete (2.0.4 AT2)', async () => {
    jest.mocked(getSiteDeleteImpact).mockResolvedValue(impact);
    const dialog = openDeleteDialog();
    const confirm = dialog.getByRole('button', { name: 'Delete for good' });
    expect(confirm).toBeDisabled();
    expect(dialog.getByRole('button', { name: 'Cancel' })).toHaveFocus();

    const deleted = within(await dialog.findByRole('region', { name: 'Records to delete' }));
    expect(deleted.getAllByRole('term').map((label) => label.textContent)).toEqual([
      'Steward assignments', 'GPX tracks', 'Page fields', 'Site assets', 'Work orders',
      'Reported conditions', 'Work order time entries',
      'Work order assignments', 'Work parties', 'Work party roles',
      'Role certificate requirements', 'Work party sign-ups', 'Condition and completion photos',
    ]);
    expect(deleted.getAllByRole('definition').map((count) => count.textContent)).toEqual([
      '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13',
    ]);
    const kept = within(dialog.getByRole('region', { name: 'Records to keep' }));
    expect(kept.getByText('Inspection reports')).toBeInTheDocument();
    expect(kept.getAllByRole('definition').map((count) => count.textContent)).toEqual(['8', '9', '3']);
    expect(confirm).toBeEnabled();
    expect(permanentlyDeleteSite).not.toHaveBeenCalled();
  });

  it('accepts zero counts on a site with no linked records (2.0.4 AT2)', async () => {
    jest.mocked(getSiteDeleteImpact).mockResolvedValue({
      ...impact,
      inspectionCount: 0,
      answerCount: 0,
      attachmentCount: 0,
      homepageImageCount: 0,
      siteStewardCount: 0,
      gpxTrackCount: 0,
      sitePageFieldCount: 0,
      siteAssetCount: 0,
      workOrderCount: 0,
      siteConditionCount: 0,
      workOrderTimeEntryCount: 0,
      workOrderAssignmentCount: 0,
      workPartyCount: 0,
      workPartyRoleCount: 0,
      workPartyRoleCertificateCount: 0,
      workPartyRoleSignupCount: 0,
      conditionPhotoCount: 0,
    });
    const dialog = openDeleteDialog();

    const deleted = within(await dialog.findByRole('region', { name: 'Records to delete' }));
    expect(deleted.getAllByText('0')).toHaveLength(13);
    expect(dialog.getByRole('button', { name: 'Delete for good' })).toBeEnabled();
  });

  it('blocks confirmation when the database returns the old impact (2.0.4 AT2 failure)', async () => {
    jest.mocked(getSiteDeleteImpact).mockResolvedValue({
      ...impact,
      workPartyCount: undefined,
    } as unknown as typeof impact);
    const dialog = openDeleteDialog();

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Deletion stopped. Ask an administrator to apply the site delete impact migration.'
    );
    expect(dialog.getByRole('button', { name: 'Delete for good' })).toBeDisabled();
    expect(permanentlyDeleteSite).not.toHaveBeenCalled();
  });

  it('blocks confirmation if the impact fails to load (2.0.4 AT2 failure)', async () => {
    jest.mocked(getSiteDeleteImpact).mockRejectedValue(new Error('Impact query failed.'));
    const dialog = openDeleteDialog();

    expect(await dialog.findByRole('alert')).toHaveTextContent('Impact query failed.');
    expect(dialog.getByRole('button', { name: 'Delete for good' })).toBeDisabled();
    expect(permanentlyDeleteSite).not.toHaveBeenCalled();
  });
  it('reports a successful delete with pending photo cleanup (2.0.4 AT4)', async () => {
    jest.mocked(getSiteDeleteImpact).mockResolvedValue(impact);
    jest.mocked(permanentlyDeleteSite).mockResolvedValue({ ...impact, photoCleanupPending: true });
    const dialog = openDeleteDialog();
    await dialog.findByRole('region', { name: 'Records to delete' });
    fireEvent.click(dialog.getByRole('button', { name: 'Delete for good' }));
    expect(await screen.findByText('Duck Lake deleted. Photo cleanup is pending. Use Retry photo cleanup.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry photo cleanup' })).toBeInTheDocument();
  });

});
