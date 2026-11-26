import React from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { useRouter } from 'next/navigation';
import AdminSitesPage from '../../app/admin/sites/page';
import * as sitesQueries from '@/utils/supabase/sites';
import * as statisticsQueries from '@/utils/supabase/statistics';
import type {
  SiteArchiveResult,
  SiteDeleteImpact,
  SiteSummary,
} from '@/utils/supabase/sites';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

jest.mock('@/utils/supabase/sites', () => ({
  getAllSites: jest.fn(),
  getArchivedSites: jest.fn(),
  getCounties: jest.fn(),
  getProtectedAreaChoices: jest.fn(),
  getSiteDeleteImpact: jest.fn(),
  archiveSite: jest.fn(),
  updateSite: jest.fn(),
  toggleSiteActive: jest.fn(),
  createSite: jest.fn(),
}));
jest.mock('@/utils/supabase/statistics', () => ({
  getTotalInspectionCount: jest.fn(),
}));

jest.mock('next/image', () => {
  function MockImage({ alt }: { alt: string }) {
    return <span role="img" aria-label={alt} />;
  }
  return MockImage;
});

jest.mock('../../app/admin/AdminNavBar', () => {
  function MockAdminNavBar() {
    return <div>AdminNavBarMock</div>;
  }
  return MockAdminNavBar;
});

jest.mock('@/components/ProtectedRoute', () => {
  function MockProtectedRoute({ children }: { children: React.ReactNode }) {
    return <div>{children}</div>;
  }
  return MockProtectedRoute;
});

jest.mock('@/components/PdfExportModal', () => {
  function MockPdfExportModal() {
    return null;
  }
  return MockPdfExportModal;
});

jest.mock('@/components/PdfExportsDropdown', () => {
  function MockPdfExportsDropdown() {
    return null;
  }
  return MockPdfExportsDropdown;
});

jest.mock('@/components/KmlImportModal', () => {
  function MockKmlImportModal() {
    return null;
  }
  return MockKmlImportModal;
});

const sites: SiteSummary[] = [
  {
    id: 27,
    namesite: 'Duck Lake',
    county: 'Quack County',
    ab_county: 4,
    inspectdate: '2026-10-01',
    is_active: true,
    archived_at: null,
  },
  {
    id: 28,
    namesite: 'Goose Marsh',
    county: 'Quack County',
    ab_county: 4,
    inspectdate: null,
    is_active: true,
    archived_at: null,
  },
];

const impact: SiteDeleteImpact = {
  siteId: 27,
  siteName: 'Duck Lake',
  inspectionCount: 3,
  answerCount: 5,
  attachmentCount: 2,
  homepageImageCount: 4,
  siteStewardCount: 1,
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
};

const archiveResult: SiteArchiveResult = {
  siteId: 27,
  siteName: 'Duck Lake',
  archivedAt: '2026-10-08T20:00:00.000Z',
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

async function renderLoadedPage() {
  render(<AdminSitesPage />);
  await screen.findByText('Duck Lake');
}

async function openArchiveDialog() {
  fireEvent.click(screen.getByTestId('archive-site-button-27'));
  await screen.findByRole('dialog', { name: 'Archive Site' });
}

describe('Admin Sites archive flow (US 2.0.4)', () => {
  const mockPush = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    (sitesQueries.getAllSites as jest.Mock).mockResolvedValue(sites);
    (sitesQueries.getArchivedSites as jest.Mock).mockResolvedValue([]);
    (sitesQueries.getCounties as jest.Mock).mockResolvedValue([]);
    (sitesQueries.getProtectedAreaChoices as jest.Mock).mockResolvedValue([]);
    (statisticsQueries.getTotalInspectionCount as jest.Mock).mockResolvedValue(10);
    (sitesQueries.getSiteDeleteImpact as jest.Mock).mockResolvedValue(impact);
    (sitesQueries.archiveSite as jest.Mock).mockResolvedValue(archiveResult);
    (sitesQueries.updateSite as jest.Mock).mockResolvedValue({ ok: true });
    (sitesQueries.toggleSiteActive as jest.Mock).mockResolvedValue(undefined);
    (sitesQueries.createSite as jest.Mock).mockResolvedValue({ ok: true });
  });

  it('opens the dialog and explains the records that stay with the site (2.0.4 AT1, 2.0.4 AT2)', async () => {
    await renderLoadedPage();
    await openArchiveDialog();

    expect(sitesQueries.getSiteDeleteImpact).toHaveBeenCalledWith(27);
    expect(await screen.findByText('3 inspection reports')).toBeInTheDocument();
    expect(screen.getByText('5 answers')).toBeInTheDocument();
    expect(screen.getByText('6 images')).toBeInTheDocument();
    expect(screen.getByText('1 steward assignments')).toBeInTheDocument();
    expect(
      screen.getByText('Imported KML boundaries will not be changed.')
    ).toBeInTheDocument();
    expect(screen.getByTestId('confirm-archive-site')).toBeEnabled();
  });

  it('keeps confirmation disabled until the impact arrives (2.0.4 AT2)', async () => {
    const pendingImpact = deferred<SiteDeleteImpact>();
    (sitesQueries.getSiteDeleteImpact as jest.Mock).mockReturnValue(
      pendingImpact.promise
    );
    await renderLoadedPage();

    await openArchiveDialog();

    expect(screen.getByTestId('archive-site-impact-loading')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-archive-site')).toBeDisabled();

    await act(async () => {
      pendingImpact.resolve(impact);
      await pendingImpact.promise;
    });

    await waitFor(() => {
      expect(screen.getByTestId('confirm-archive-site')).toBeEnabled();
    });
  });

  it('ignores impact counts that belong to a different site (2.0.4 AT2)', async () => {
    (sitesQueries.getSiteDeleteImpact as jest.Mock).mockResolvedValue({
      ...impact,
      siteId: 28,
      siteName: 'Goose Marsh',
    });
    await renderLoadedPage();

    await openArchiveDialog();

    await waitFor(() => {
      expect(sitesQueries.getSiteDeleteImpact).toHaveBeenCalledWith(27);
    });
    expect(screen.queryByText('3 inspection reports')).not.toBeInTheDocument();
    expect(screen.getByTestId('confirm-archive-site')).toBeDisabled();
  });

  it('closes the dialog without archiving when the administrator cancels (2.0.4 AT1)', async () => {
    await renderLoadedPage();
    await openArchiveDialog();
    await screen.findByText('3 inspection reports');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(sitesQueries.archiveSite).not.toHaveBeenCalled();
    expect(screen.getByText('Duck Lake')).toBeInTheDocument();
  });

  it('removes the site card after a successful confirmed archive (2.0.4 AT1)', async () => {
    await renderLoadedPage();
    await openArchiveDialog();
    await screen.findByText('3 inspection reports');

    fireEvent.click(screen.getByTestId('confirm-archive-site'));

    await waitFor(() => {
      expect(sitesQueries.archiveSite).toHaveBeenCalledWith(27);
      expect(screen.queryByText('Duck Lake')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Goose Marsh')).toBeInTheDocument();
    // Archiving the site keeps its reports in the total.
    expect(screen.getByText('Total Reports').closest('.stat-card')).toHaveTextContent('10');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the site and dialog visible when the archive fails (2.0.4 AT4)', async () => {
    (sitesQueries.archiveSite as jest.Mock).mockRejectedValue(
      new Error('Site 27 is already archived')
    );
    await renderLoadedPage();
    await openArchiveDialog();
    await screen.findByText('3 inspection reports');

    fireEvent.click(screen.getByTestId('confirm-archive-site'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Site 27 is already archived'
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getAllByText('Duck Lake')).toHaveLength(2);
  });

  it('shows an impact error and never enables confirmation (2.0.4 AT2)', async () => {
    (sitesQueries.getSiteDeleteImpact as jest.Mock).mockRejectedValue(
      new Error('Impact query failed')
    );
    await renderLoadedPage();

    await openArchiveDialog();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impact query failed'
    );
    expect(screen.getByTestId('confirm-archive-site')).toBeDisabled();
    expect(sitesQueries.archiveSite).not.toHaveBeenCalled();
  });

  it('prevents a second confirmation while archiving is pending (2.0.4 AT1)', async () => {
    const pendingArchive = deferred<SiteArchiveResult>();
    (sitesQueries.archiveSite as jest.Mock).mockReturnValue(
      pendingArchive.promise
    );
    await renderLoadedPage();
    await openArchiveDialog();
    await screen.findByText('3 inspection reports');
    const confirmButton = screen.getByTestId('confirm-archive-site');

    fireEvent.click(confirmButton);

    expect(confirmButton).toBeDisabled();
    fireEvent.click(confirmButton);
    expect(sitesQueries.archiveSite).toHaveBeenCalledTimes(1);

    await act(async () => {
      pendingArchive.resolve(archiveResult);
      await pendingArchive.promise;
    });

    await waitFor(() => {
      expect(screen.queryByText('Duck Lake')).not.toBeInTheDocument();
    });
  });

  it('links to the archived sites page with the archived count', async () => {
    (sitesQueries.getArchivedSites as jest.Mock).mockResolvedValue([
      { ...sites[0], archived_at: '2026-10-08T20:00:00.000Z' },
    ]);
    await renderLoadedPage();

    const archivedButton = await screen.findByTestId('archived-sites-button');
    expect(archivedButton).toHaveTextContent('Archived (1)');

    fireEvent.click(archivedButton);

    expect(mockPush).toHaveBeenCalledWith('/admin/sites/archived');
  });
});
