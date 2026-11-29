import React from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useRouter } from 'next/navigation';
import ArchivedSitesPage from '../../app/admin/sites/archived/page';
import * as supabaseQueries from '@/utils/supabase/sites';
import type {
  SiteDeleteImpact,
  SiteRestoreResult,
  SiteSummary,
} from '@/utils/supabase/sites';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

jest.mock('@/utils/supabase/sites', () => ({
  getArchivedSites: jest.fn(),
  restoreSite: jest.fn(),
  permanentlyDeleteSite: jest.fn(),
  getSiteDeleteImpact: jest.fn(),
  retrySitePhotoCleanup: jest.fn(),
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

const archivedSites: SiteSummary[] = [
  {
    id: 27,
    namesite: 'Duck Lake',
    county: 'Quack County',
    ab_county: 4,
    inspectdate: '2026-10-01',
    is_active: true,
    archived_at: '2026-10-08T20:00:00.000Z',
  },
  {
    id: 28,
    namesite: 'Goose Marsh',
    county: 'Quack County',
    ab_county: 4,
    inspectdate: null,
    is_active: true,
    archived_at: '2026-10-07T09:30:00.000Z',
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

const restoreResult: SiteRestoreResult = {
  siteId: 27,
  siteName: 'Duck Lake',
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
  render(<ArchivedSitesPage />);
  await screen.findByText('Duck Lake');
}

async function openPermanentDeleteDialog(siteId = 27) {
  fireEvent.click(screen.getByTestId('permanent-delete-site-button-' + siteId));
  await screen.findByRole('dialog', { name: 'Permanently Delete Site' });
}

describe('Admin archived sites page (US 2.0.4)', () => {
  const mockPush = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    (supabaseQueries.getArchivedSites as jest.Mock).mockResolvedValue(archivedSites);
    (supabaseQueries.restoreSite as jest.Mock).mockResolvedValue(restoreResult);
    (supabaseQueries.permanentlyDeleteSite as jest.Mock).mockResolvedValue(impact);
    (supabaseQueries.getSiteDeleteImpact as jest.Mock).mockResolvedValue(impact);
  });

  it('lists the archived sites with their archive dates', async () => {
    await renderLoadedPage();

    expect(screen.getByText('Duck Lake')).toBeInTheDocument();
    expect(screen.getByText('Goose Marsh')).toBeInTheDocument();
    expect(screen.getByText('2 sites archived')).toBeInTheDocument();
    expect(screen.getByText(/Archived Oct 8, 2026/)).toBeInTheDocument();
    expect(screen.getByText('Last inspection Oct 1, 2026')).toBeInTheDocument();
    expect(screen.getByText('No inspection date')).toBeInTheDocument();
    expect(screen.getAllByText('Archived')).toHaveLength(2);
  });

  it('shows an empty state when no sites are archived', async () => {
    (supabaseQueries.getArchivedSites as jest.Mock).mockResolvedValue([]);
    render(<ArchivedSitesPage />);

    expect(await screen.findByText('No archived sites')).toBeInTheDocument();
  });

  it.each(['Cancel', 'Close permanent delete confirmation'])(
    '(2.0.4 AT1, S5-DEL-04) focuses Cancel and restores focus after dismissing with %s',
    async (dismissLabel) => {
      await renderLoadedPage();
      const opener = screen.getByTestId('permanent-delete-site-button-27');
      await openPermanentDeleteDialog();

      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
      fireEvent.click(screen.getByRole('button', { name: dismissLabel }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await waitFor(() => expect(opener).toHaveFocus());
      expect(supabaseQueries.permanentlyDeleteSite).not.toHaveBeenCalled();
    },
  );

  it('restores a site and removes it from the archived list', async () => {
    await renderLoadedPage();

    fireEvent.click(screen.getByTestId('restore-site-button-27'));

    await waitFor(() => {
      expect(supabaseQueries.restoreSite).toHaveBeenCalledWith(27);
      expect(screen.queryByText('Duck Lake')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Goose Marsh')).toBeInTheDocument();
  });

  it('keeps the site in the list when the restore fails', async () => {
    (supabaseQueries.restoreSite as jest.Mock).mockRejectedValue(
      new Error('Site 27 is not archived')
    );
    await renderLoadedPage();

    fireEvent.click(screen.getByTestId('restore-site-button-27'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Site 27 is not archived'
    );
    expect(screen.getByText('Duck Lake')).toBeInTheDocument();
  });

  it('permanently deletes a site after confirmation (2.0.4 AT1)', async () => {
    await renderLoadedPage();
    await openPermanentDeleteDialog();

    expect(supabaseQueries.getSiteDeleteImpact).toHaveBeenCalledWith(27);
    const kept = within(await screen.findByRole('region', { name: 'Records to keep' }));
    expect(kept.getByText('Inspection reports')).toBeInTheDocument();
    expect(kept.getByText('Report attachments and homepage images')).toBeInTheDocument();
    expect(kept.getAllByRole('definition').map((count) => count.textContent)).toEqual(['3', '5', '6']);
    expect(screen.getByTestId('confirm-permanent-delete-site')).toBeEnabled();

    fireEvent.click(screen.getByTestId('confirm-permanent-delete-site'));

    await waitFor(() => {
      expect(supabaseQueries.permanentlyDeleteSite).toHaveBeenCalledWith(27);
      expect(screen.queryByText('Duck Lake')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Goose Marsh')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps confirmation disabled until the impact arrives (2.0.4 AT2)', async () => {
    const pendingImpact = deferred<SiteDeleteImpact>();
    (supabaseQueries.getSiteDeleteImpact as jest.Mock).mockReturnValue(
      pendingImpact.promise
    );
    await renderLoadedPage();

    await openPermanentDeleteDialog();

    expect(screen.getByTestId('permanent-delete-impact-loading')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-permanent-delete-site')).toBeDisabled();

    await act(async () => {
      pendingImpact.resolve(impact);
      await pendingImpact.promise;
    });

    await waitFor(() => {
      expect(screen.getByTestId('confirm-permanent-delete-site')).toBeEnabled();
    });
  });

  it('lists the records that will be deleted and the records that will stay (2.0.4 AT2)', async () => {
    await renderLoadedPage();
    await openPermanentDeleteDialog();

    const connectedRecords = screen.getByRole('region', { name: 'Connected records' });
    connectedRecords.focus();
    expect(connectedRecords).toHaveFocus();
    const deleted = within(await within(connectedRecords).findByRole('region', { name: 'Records to delete' }));
    expect(deleted.getAllByRole('term').map((label) => label.textContent)).toEqual([
      'Steward assignments', 'GPX tracks', 'Page fields', 'Site assets', 'Work orders',
      'Reported conditions', 'Work order time entries',
      'Work order assignments', 'Work parties', 'Work party roles',
      'Role certificate requirements', 'Work party sign-ups', 'Condition and completion photos',
    ]);
    expect(deleted.getAllByRole('definition').map((count) => count.textContent)).toEqual([
      '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13',
    ]);
    expect(screen.getByRole('heading', { name: 'Records to keep' })).toBeInTheDocument();
  });

  it('ignores a closed dialog response while the next site loads (2.0.4 AT2 failure)', async () => {
    const firstImpact = deferred<SiteDeleteImpact>();
    const currentImpact = deferred<SiteDeleteImpact>();
    jest.mocked(supabaseQueries.getSiteDeleteImpact)
      .mockReturnValueOnce(firstImpact.promise)
      .mockReturnValueOnce(currentImpact.promise);
    await renderLoadedPage();
    await openPermanentDeleteDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await openPermanentDeleteDialog(28);

    await act(async () => firstImpact.reject(new Error('Previous impact failed.')));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByTestId('permanent-delete-impact-loading')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-permanent-delete-site')).toBeDisabled();

    await act(async () => currentImpact.resolve({ ...impact, siteId: 28, siteName: 'Goose Marsh' }));
    expect(screen.getByTestId('confirm-permanent-delete-site')).toBeEnabled();
  });

  it('keeps the current counts when a closed dialog responds later (2.0.4 AT2 failure)', async () => {
    const firstImpact = deferred<SiteDeleteImpact>();
    jest.mocked(supabaseQueries.getSiteDeleteImpact)
      .mockReturnValueOnce(firstImpact.promise)
      .mockResolvedValueOnce({ ...impact, siteId: 28, siteName: 'Goose Marsh', gpxTrackCount: 42 });
    await renderLoadedPage();
    await openPermanentDeleteDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await openPermanentDeleteDialog(28);
    await screen.findByRole('region', { name: 'Records to delete' });

    await act(async () => firstImpact.resolve(impact));

    const deleted = within(screen.getByRole('region', { name: 'Records to delete' }));
    expect(deleted.getByText('42')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-permanent-delete-site')).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('blocks confirmation when the database returns the old impact (2.0.4 AT2 failure)', async () => {
    (supabaseQueries.getSiteDeleteImpact as jest.Mock).mockResolvedValue({
      ...impact,
      workPartyCount: undefined,
    });
    await renderLoadedPage();
    await openPermanentDeleteDialog();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Deletion stopped. Ask an administrator to apply the site delete impact migration.'
    );
    expect(screen.getByTestId('confirm-permanent-delete-site')).toBeDisabled();
    expect(supabaseQueries.permanentlyDeleteSite).not.toHaveBeenCalled();
  });

  it('closes the dialog without deleting when the administrator cancels (2.0.4 AT1)', async () => {
    await renderLoadedPage();
    await openPermanentDeleteDialog();
    await screen.findByRole('region', { name: 'Records to keep' });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(supabaseQueries.permanentlyDeleteSite).not.toHaveBeenCalled();
    expect(screen.getByText('Duck Lake')).toBeInTheDocument();
  });

  it('keeps the site and dialog visible when the permanent delete fails (2.0.4 AT4)', async () => {
    (supabaseQueries.permanentlyDeleteSite as jest.Mock).mockRejectedValue(
      new Error('Delete transaction failed')
    );
    await renderLoadedPage();
    await openPermanentDeleteDialog();
    await screen.findByRole('region', { name: 'Records to keep' });

    fireEvent.click(screen.getByTestId('confirm-permanent-delete-site'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Delete transaction failed'
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getAllByText('Duck Lake')).toHaveLength(2);
  });

  it('prevents a second confirmation while deletion is pending (2.0.4 AT1)', async () => {
    const pendingDelete = deferred<SiteDeleteImpact>();
    (supabaseQueries.permanentlyDeleteSite as jest.Mock).mockReturnValue(
      pendingDelete.promise
    );
    await renderLoadedPage();
    await openPermanentDeleteDialog();
    await screen.findByRole('region', { name: 'Records to keep' });
    const confirmButton = screen.getByTestId('confirm-permanent-delete-site');

    fireEvent.click(confirmButton);

    expect(confirmButton).toBeDisabled();
    fireEvent.click(confirmButton);
    expect(supabaseQueries.permanentlyDeleteSite).toHaveBeenCalledTimes(1);

    await act(async () => {
      pendingDelete.resolve(impact);
      await pendingDelete.promise;
    });

    await waitFor(() => {
      expect(screen.queryByText('Duck Lake')).not.toBeInTheDocument();
    });
  });

  it('navigates back to the sites page', async () => {
    await renderLoadedPage();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(mockPush).toHaveBeenCalledWith('/admin/sites');
  });
  it('keeps deletion successful and offers cleanup retry after a storage failure (2.0.4 AT4)', async () => {
    jest.mocked(supabaseQueries.permanentlyDeleteSite).mockResolvedValue({ ...impact, photoCleanupPending: true });
    await renderLoadedPage();
    await openPermanentDeleteDialog();
    fireEvent.click(screen.getByTestId('confirm-permanent-delete-site'));
    expect(await screen.findByText('Site deleted. Photo cleanup is pending. Use Retry photo cleanup.')).toBeInTheDocument();
    expect(screen.queryByText('Duck Lake')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry photo cleanup' })).toBeInTheDocument();
    jest.mocked(supabaseQueries.retrySitePhotoCleanup).mockResolvedValue({ removed: 1, pending: 0 });
    fireEvent.click(screen.getByRole('button', { name: 'Retry photo cleanup' }));
    expect(await screen.findByText('Photo cleanup is complete.')).toBeInTheDocument();
    expect(screen.queryByText('Site deleted. Photo cleanup is pending. Use Retry photo cleanup.')).not.toBeInTheDocument();
  });

  it.each(['partial', 'failed'] as const)('keeps the pending notice after a %s retry (2.0.4 AT4)', async (outcome) => {
    jest.mocked(supabaseQueries.permanentlyDeleteSite).mockResolvedValue({ ...impact, photoCleanupPending: true });
    await renderLoadedPage();
    await openPermanentDeleteDialog();
    fireEvent.click(screen.getByTestId('confirm-permanent-delete-site'));
    await screen.findByText('Site deleted. Photo cleanup is pending. Use Retry photo cleanup.');
    if (outcome === 'partial') {
      jest.mocked(supabaseQueries.retrySitePhotoCleanup).mockResolvedValue({ removed: 1, pending: 2 });
    } else {
      jest.mocked(supabaseQueries.retrySitePhotoCleanup).mockRejectedValue(new Error('Storage failed'));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Retry photo cleanup' }));
    await screen.findByText(outcome === 'partial'
      ? '1 photos cleaned up. 2 still pending. Retry to continue.'
      : 'Photo cleanup could not finish. Try again.');
    expect(screen.getByText('Site deleted. Photo cleanup is pending. Use Retry photo cleanup.')).toBeInTheDocument();
  });

});
