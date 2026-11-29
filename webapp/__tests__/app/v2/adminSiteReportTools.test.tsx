import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminSiteTools from '@/app/v2/_components/admin/AdminSiteTools';
import AdminReportActions from '@/app/v2/_components/admin/AdminReportActions';
import {
  archiveSite,
  getSiteDeleteImpact,
  getSitePageFields,
  updateSitePageFields,
  type SitePageFieldValue,
} from '@/utils/supabase/sites';
import {
  archiveSiteInspectionReport,
  getFormResponsesBySiteAdmin,
  getSiteInspectionReportDeleteImpact,
  setFormResponseActive,
} from '@/utils/supabase/reports';
import { getAllUsers } from '@/utils/admin-actions';
import { downloadFile, refreshSite, toast } from '@/app/v2/_components/admin/shared';
import { invalidate } from '@/app/v2/_lib/useApi';
import type { Report, SiteSummary } from '@/lib/api/v1/types';

// The admin site and report menus of the v2 site page: exports, data quality, links, archive, disable.

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush, replace: jest.fn() }) }));
jest.mock('@/utils/supabase/sites', () => ({
  archiveSite: jest.fn(),
  getSiteDeleteImpact: jest.fn(),
  getSitePageFields: jest.fn(),
  updateSitePageFields: jest.fn(),
}));
jest.mock('@/utils/supabase/reports', () => ({
  getFormResponsesBySiteAdmin: jest.fn(),
  setFormResponseActive: jest.fn(),
  getSiteInspectionReportDeleteImpact: jest.fn(),
  archiveSiteInspectionReport: jest.fn(),
}));
jest.mock('@/utils/admin-actions', () => ({ getAllUsers: jest.fn(), reassignReportOwner: jest.fn() }));
jest.mock('@/utils/steward-actions', () => ({ searchStewards: jest.fn(), assignSiteSteward: jest.fn() }));
jest.mock('@/app/v2/_components/admin/SiteSheet', () => ({ SiteSheet: () => null }));
jest.mock('@/app/v2/_components/admin/BoundaryColorSheet', () => ({ BoundaryColorSheet: () => null }));
jest.mock('@/app/v2/_components/flows/ui', () => ({
  ...jest.requireActual<typeof import('@/app/v2/_components/flows/ui')>('@/app/v2/_components/flows/ui'),
  btn: {},
  inputCls: '',
  ErrorState: () => null,
}));
jest.mock('@/app/v2/_components/admin/shared', () => ({
  useIsAdmin: () => true,
  refreshSite: jest.fn(),
  toast: jest.fn(),
  downloadFile: jest.fn(),
  plural: (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`,
  errMsg: (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback),
  MenuRule: () => null,
  MenuRow: ({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) => (
    <button onClick={onClick} disabled={disabled}>
      {label}
    </button>
  ),
  Toggle: ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
    <input type="checkbox" aria-label={label} checked={checked} onChange={(e) => onChange(e.target.checked)} />
  ),
  ImpactList: ({ rows }: { rows: [string, number][] | null }) => (
    <ul>{rows?.map(([label, n]) => <li key={label}>{`${label}: ${n}`}</li>)}</ul>
  ),
  Confirm: ({
    open,
    title,
    confirmLabel,
    ready,
    busy,
    error,
    onConfirm,
    children,
  }: {
    open: boolean;
    title: string;
    confirmLabel: string;
    ready: boolean;
    busy: boolean;
    error: string | null;
    onConfirm: () => void;
    children: React.ReactNode;
  }) =>
    open ? (
      <div role="dialog" aria-label={title}>
        {children}
        {error && <p role="alert">{error}</p>}
        <button onClick={onConfirm} disabled={!ready || busy}>
          {confirmLabel}
        </button>
      </div>
    ) : null,
}));

const site = { id: 7, name: 'Northwest', steward: null, isActive: true } as unknown as SiteSummary;
const rows = [
  {
    id: 1,
    inspection_date: '2026-10-01',
    inspection_no: '2026-001',
    naturalness_score: 'Good',
    naturalness_details: 'Quiet "creek"',
    steward: 'Ann',
    answers: [{}],
    is_active: true,
  },
  { id: 2, inspection_date: null, created_at: null, naturalness_score: '', naturalness_details: '', steward: null, answers: [], is_active: false },
];
const report = { id: 42, siteSlug: 'Northwest', siteName: 'Northwest', date: '2023-07-23', isActive: true } as Report;

beforeEach(() => {
  jest.clearAllMocks();
  invalidate('admin:');
  jest.mocked(getFormResponsesBySiteAdmin).mockResolvedValue(rows as unknown as Awaited<ReturnType<typeof getFormResponsesBySiteAdmin>>);
  jest.mocked(getSitePageFields).mockResolvedValue([]);
});

const openSiteMenu = () => {
  render(<AdminSiteTools slug="Northwest" site={site} />);
  fireEvent.click(screen.getByRole('button', { name: 'Manage' }));
};

const showLinksForm = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Links and visibility' }));
  await screen.findByLabelText('SAPAA website link');
  return screen.getByRole('dialog', { name: 'Links and visibility' });
};

const openLinksForm = () => {
  openSiteMenu();
  return showLinksForm();
};

const pressEscape = (dialog: HTMLElement) => fireEvent(dialog, new Event('cancel', { cancelable: true }));

describe('admin site tools', () => {
  it('(#692) names the single site once in the PDF export dialog', async () => {
    openSiteMenu();
    const menu = within(screen.getByRole('dialog', { name: 'Manage site' }));
    fireEvent.click(menu.getByRole('button', { name: 'Export PDF' }));

    const dialog = await screen.findByRole('dialog', { name: 'Export PDF Report' });
    expect(dialog).toHaveAccessibleDescription(site.name);
    expect(within(dialog).getAllByText(site.name)).toHaveLength(1);
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Export PDF' })).toBeEnabled());
  });

  it('(#633) downloads formula-like report text safely in CSV and unchanged in JSON', async () => {
    const reports = [{ ...rows[0], naturalness_details: '=Quiet "creek"' }, rows[1]];
    jest.mocked(getFormResponsesBySiteAdmin).mockResolvedValueOnce(
      reports as unknown as Awaited<ReturnType<typeof getFormResponsesBySiteAdmin>>,
    );
    openSiteMenu();
    const downloadCsv = screen.getByRole('button', { name: 'Download CSV' });
    await waitFor(() => expect(downloadCsv).toBeEnabled());
    fireEvent.click(downloadCsv);
    const [name, csv, type] = (downloadFile as jest.Mock).mock.calls[0];
    expect([name, type]).toEqual(['Northwest-inspections.csv', 'text/csv']);
    expect(csv.split('\n')).toEqual([
      '"Date","Score","Steward","Naturalness Details","Active"',
      `"2026-10-01","Good","Ann","'=Quiet ""creek""","Yes"`,
      '"","","","","No"',
    ]);
    expect(toast).toHaveBeenCalledWith('CSV downloaded: 2 reports.');

    fireEvent.click(screen.getByRole('button', { name: 'Download JSON' }));
    const [jsonName, json] = (downloadFile as jest.Mock).mock.calls[1];
    expect(jsonName).toBe('Northwest-inspections.json');
    expect(JSON.parse(json)).toEqual({ site, inspections: reports });
  });

  it('keeps the exports off until the reports load', async () => {
    openSiteMenu();
    const downloadCsv = screen.getByRole('button', { name: 'Download CSV' });
    expect(downloadCsv).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Data quality' })).toBeDisabled();
    await waitFor(() => expect(downloadCsv).toBeEnabled());
  });

  it('scores each report and names what is missing', async () => {
    openSiteMenu();
    const dataQuality = screen.getByRole('button', { name: 'Data quality' });
    await waitFor(() => expect(dataQuality).toBeEnabled());
    fireEvent.click(dataQuality);
    const sheet = screen.getByRole('dialog', { name: 'Data quality' });
    expect(sheet).toHaveTextContent('All data present');
    expect(sheet).toHaveTextContent('100%');
    expect(sheet).toHaveTextContent('Missing date, Missing naturalness score, No answers recorded, Missing naturalness details');
    expect(sheet).toHaveTextContent('30%');
    expect(sheet).toHaveTextContent('Disabled');
  });

  it('archives the site after showing what is connected, then leaves the page', async () => {
    (getSiteDeleteImpact as jest.Mock).mockResolvedValue({
      inspectionCount: 3,
      answerCount: 40,
      attachmentCount: 2,
      homepageImageCount: 1,
      siteStewardCount: 1,
    });
    (archiveSite as jest.Mock).mockResolvedValue(undefined);
    openSiteMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Archive site' }));
    expect(await screen.findByText('Photos: 3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Archive site' }));
    await waitFor(() => expect(archiveSite).toHaveBeenCalledWith(7));
    expect(toast).toHaveBeenCalledWith('Northwest archived. Restore it from Archived sites.');
    expect(mockPush).toHaveBeenCalledWith('/v2/sites');
  });

  it('shows an archive failure and stays on the site', async () => {
    (getSiteDeleteImpact as jest.Mock).mockResolvedValue({
      inspectionCount: 0,
      answerCount: 0,
      attachmentCount: 0,
      homepageImageCount: 0,
      siteStewardCount: 0,
    });
    (archiveSite as jest.Mock).mockRejectedValue(new Error('Archive failed'));
    openSiteMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Archive site' }));
    await screen.findByText('Inspection reports: 0');
    fireEvent.click(screen.getByRole('button', { name: 'Archive site' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Archive failed');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('(F006b AT4) saves the site links and visibility and returns focus to Manage', async () => {
    (updateSitePageFields as jest.Mock).mockResolvedValue({ ok: true });
    const sheet = await openLinksForm();
    expect(screen.getByLabelText('SAPAA website link')).toHaveValue('https://sapaastewards.com/');
    fireEvent.change(screen.getByLabelText('iNaturalist link'), { target: { value: 'https://www.inaturalist.org/places/1' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Designated steward' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save site page' }));
    await waitFor(() =>
      expect(updateSitePageFields).toHaveBeenCalledWith(7, [
        { fieldKey: 'sapaa_website', value: 'https://sapaastewards.com/', isVisible: true },
        { fieldKey: 'inaturalist', value: 'https://www.inaturalist.org/places/1', isVisible: true },
        { fieldKey: 'designated_steward', value: '', isVisible: false },
      ]),
    );
    expect(refreshSite).toHaveBeenCalledWith('Northwest');
    expect(toast).toHaveBeenCalledWith('Site page saved.');
    expect(sheet).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Manage' })).toHaveFocus());
  });

  it('(F006b AT4, 2.0.5 AT4) shows a save failure and keeps the draft available for retry', async () => {
    (updateSitePageFields as jest.Mock).mockResolvedValue({ ok: false, error: 'Not a valid link' });
    const sheet = await openLinksForm();
    const link = screen.getByLabelText('SAPAA website link');
    fireEvent.change(link, { target: { value: 'https://example.org/updated' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save site page' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Not a valid link');
    expect(sheet).toBeInTheDocument();
    expect(link).toHaveValue('https://example.org/updated');
    expect(screen.getByRole('button', { name: 'Save site page' })).toBeEnabled();
    expect(refreshSite).not.toHaveBeenCalled();
    expect(getSitePageFields).toHaveBeenCalledTimes(1);
  });

  it('(2.0.5 AT3, 2.0.5 AT4) keeps saved visibility when a later edit changes a different link', async () => {
    let savedFields: SitePageFieldValue[] = [];
    jest.mocked(getSitePageFields).mockImplementation(async () => savedFields);
    jest.mocked(updateSitePageFields).mockImplementation(async (_siteId, fields) => {
      savedFields = fields;
      return { ok: true };
    });
    const sheet = await openLinksForm();
    const visibility = screen.getByRole('checkbox', { name: 'iNaturalist' });
    expect(visibility).toBeChecked();
    fireEvent.click(visibility);
    fireEvent.click(screen.getByRole('button', { name: 'Save site page' }));
    await waitFor(() => expect(sheet).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Manage' }));
    const reopenedSheet = await showLinksForm();
    expect(screen.getByRole('checkbox', { name: 'iNaturalist' })).not.toBeChecked();
    const updatedLink = 'https://example.org/updated';
    fireEvent.change(screen.getByLabelText('SAPAA website link'), { target: { value: updatedLink } });
    fireEvent.click(screen.getByRole('button', { name: 'Save site page' }));
    await waitFor(() => expect(reopenedSheet).not.toBeInTheDocument());
    expect(updateSitePageFields).toHaveBeenNthCalledWith(2, 7, expect.arrayContaining([
      expect.objectContaining({ fieldKey: 'inaturalist', isVisible: false }),
      expect.objectContaining({ fieldKey: 'sapaa_website', value: updatedLink }),
    ]));
  });

  it('(F006b AT1, F006b AT2) keeps an edited link after a backdrop click', async () => {
    const sheet = await openLinksForm();
    const link = screen.getByLabelText('SAPAA website link');
    fireEvent.change(link, { target: { value: 'https://example.org/updated' } });
    fireEvent.click(sheet);
    expect(sheet).toHaveAttribute('open');
    expect(sheet).toBeInTheDocument();
    expect(link).toHaveValue('https://example.org/updated');
    expect(updateSitePageFields).not.toHaveBeenCalled();
  });

  it('(F006b AT2) keeps the draft through normal pointer and keyboard use', async () => {
    const user = userEvent.setup();
    const sheet = await openLinksForm();
    const link = screen.getByLabelText('SAPAA website link');
    await user.clear(link);
    await user.type(link, 'https://example.org/updated');
    await user.tab();
    const visibility = screen.getByRole('checkbox', { name: 'iNaturalist' });
    expect(visibility).toHaveFocus();
    await user.keyboard(' ');
    expect(visibility).not.toBeChecked();
    expect(sheet).toBeInTheDocument();
    expect(link).toHaveValue('https://example.org/updated');
  });

  it.each(['Cancel', 'Close', 'Escape'])('(F006b AT3) protects unsaved changes on %s', async (action) => {
    const sheet = await openLinksForm();
    const link = screen.getByLabelText('SAPAA website link');
    fireEvent.change(link, { target: { value: 'https://example.org/updated' } });
    const tryClose = () => {
      if (action === 'Escape') pressEscape(sheet);
      else fireEvent.click(screen.getByRole('button', { name: action }));
    };

    tryClose();
    expect(screen.getByRole('alert')).toHaveTextContent('Discard unsaved changes?');
    expect(screen.getByRole('button', { name: 'Keep editing' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.queryByText('Discard unsaved changes?')).not.toBeInTheDocument();
    expect(link).toHaveValue('https://example.org/updated');

    tryClose();
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(sheet).not.toBeInTheDocument();
    expect(updateSitePageFields).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Manage' })).toHaveFocus());
    fireEvent.click(screen.getByRole('button', { name: 'Manage' }));
    await showLinksForm();
    expect(screen.getByLabelText('SAPAA website link')).toHaveValue('https://sapaastewards.com/');
  });

  it('(F006b AT3) closes without confirmation after all edits are reverted', async () => {
    const sheet = await openLinksForm();
    const link = screen.getByLabelText('SAPAA website link');
    fireEvent.change(link, { target: { value: 'https://example.org/updated' } });
    fireEvent.change(link, { target: { value: 'https://sapaastewards.com/' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(sheet).not.toBeInTheDocument();
    expect(updateSitePageFields).not.toHaveBeenCalled();
  });

  it('(F006b AT3, F006b AT4) blocks dismissal and a second submission while saving', async () => {
    let settle!: (result: { ok: false; error: string }) => void;
    jest.mocked(updateSitePageFields).mockReturnValueOnce(new Promise((resolve) => { settle = resolve; }));
    const sheet = await openLinksForm();
    const link = screen.getByLabelText('SAPAA website link');
    fireEvent.change(link, { target: { value: 'https://example.org/updated' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save site page' }));
    expect(screen.getByRole('button', { name: 'Saving site page…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    pressEscape(sheet);
    fireEvent.click(sheet);
    fireEvent.submit(link.closest('form')!);
    expect(sheet).toBeInTheDocument();
    expect(updateSitePageFields).toHaveBeenCalledTimes(1);
    settle({ ok: false, error: 'Save failed' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Save failed');
    expect(link).toHaveValue('https://example.org/updated');
  });
});

describe('admin report actions', () => {
  const openReportMenu = (r: Report = report) => {
    render(<AdminReportActions report={r} />);
    fireEvent.click(screen.getByRole('button', { name: /Manage report/ }));
  };

  it('disables a report so stewards no longer see it', async () => {
    (setFormResponseActive as jest.Mock).mockResolvedValue(undefined);
    openReportMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Disable report' }));
    await waitFor(() => expect(setFormResponseActive).toHaveBeenCalledWith(42, false));
    expect(toast).toHaveBeenCalledWith(expect.stringMatching(/disabled\. Stewards no longer see it\.$/));
    expect(refreshSite).toHaveBeenCalledWith('Northwest');
  });

  it('enables a disabled report, and says when the change fails', async () => {
    (setFormResponseActive as jest.Mock).mockRejectedValue(new Error('No change'));
    openReportMenu({ ...report, isActive: false, inspectionNo: '2023-007' } as Report);
    expect(screen.getByText('Disabled, hidden from stewards')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Enable report' }));
    await waitFor(() => expect(setFormResponseActive).toHaveBeenCalledWith(42, true));
    expect(toast).toHaveBeenCalledWith('No change', 'error');
  });

  it('(F019a AT1, AT3) keeps the optional reason after failure and sends it on retry', async () => {
    (getSiteInspectionReportDeleteImpact as jest.Mock).mockResolvedValue({ answerCount: 12, attachmentCount: 2 });
    (archiveSiteInspectionReport as jest.Mock).mockRejectedValueOnce(new Error('Archive failed')).mockResolvedValueOnce(undefined);
    openReportMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Archive report' }));
    const confirm = await screen.findByRole('button', { name: /^Archive/ });
    await waitFor(() => expect(confirm).toBeEnabled());
    const reason = screen.getByRole('textbox', { name: 'Reason for archive (optional)' });
    expect(reason).not.toBeRequired();
    fireEvent.change(reason, { target: { value: 'Duplicate report' } });

    fireEvent.click(confirm);
    expect(await screen.findByRole('alert')).toHaveTextContent('Archive failed');
    expect(reason).toHaveValue('Duplicate report');
    expect(refreshSite).not.toHaveBeenCalled();
    expect(archiveSiteInspectionReport).toHaveBeenLastCalledWith(42, 'Duplicate report');
    fireEvent.click(confirm);
    await waitFor(() => expect(archiveSiteInspectionReport).toHaveBeenCalledTimes(2));
    expect(toast).toHaveBeenCalledWith(expect.stringMatching(/archived\. Restore it from Reports, Archived\.$/));
  });

  it('(F019a AT1) archives with an empty optional reason', async () => {
    (getSiteInspectionReportDeleteImpact as jest.Mock).mockResolvedValue({ answerCount: 12, attachmentCount: 2 });
    (archiveSiteInspectionReport as jest.Mock).mockResolvedValue(undefined);
    openReportMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Archive report' }));
    const confirm = await screen.findByRole('button', { name: /^Archive/ });
    await waitFor(() => expect(confirm).toBeEnabled());

    fireEvent.click(confirm);
    await waitFor(() => expect(archiveSiteInspectionReport).toHaveBeenCalledWith(42, ''));
    expect(refreshSite).toHaveBeenCalledWith('Northwest');
  });

  it('says when the accounts for a new owner do not load', async () => {
    (getAllUsers as jest.Mock).mockRejectedValue(new Error('down'));
    openReportMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Change report owner' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Accounts did not load. Close and try again.');
  });
});
