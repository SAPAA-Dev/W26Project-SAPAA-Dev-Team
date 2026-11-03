import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminSiteTools from '@/app/v2/_components/admin/AdminSiteTools';
import AdminReportActions from '@/app/v2/_components/admin/AdminReportActions';
import {
  archiveSite,
  archiveSiteInspectionReport,
  getSiteDeleteImpact,
  getSiteInspectionReportDeleteImpact,
  setFormResponseActive,
  updateSitePageFields,
} from '@/utils/supabase/queries';
import { getAllUsers } from '@/utils/admin-actions';
import { downloadFile, refreshSite, toast } from '@/app/v2/_components/admin/shared';
import type { Report, SiteSummary } from '@/lib/api/v1/types';

// The admin site and report menus of the v2 site page: exports, data quality, links, archive, disable.

const mockPush = jest.fn();
let mockData: Record<string, unknown> = {};
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush, replace: jest.fn() }) }));
jest.mock('@/app/v2/_lib/useApi', () => ({
  useApi: (key: string | null) => ({ data: key ? mockData[key] : undefined, error: null, refetch: jest.fn() }),
  invalidate: jest.fn(),
}));
jest.mock('@/utils/supabase/queries', () => ({
  archiveSite: jest.fn(),
  getFormResponsesBySiteAdmin: jest.fn(),
  getSiteDeleteImpact: jest.fn(),
  getSitePageFields: jest.fn(),
  updateSitePageFields: jest.fn(),
  setFormResponseActive: jest.fn(),
  getSiteInspectionReportDeleteImpact: jest.fn(),
  archiveSiteInspectionReport: jest.fn(),
}));
jest.mock('@/utils/admin-actions', () => ({ getAllUsers: jest.fn(), reassignReportOwner: jest.fn() }));
jest.mock('@/utils/steward-actions', () => ({ searchStewards: jest.fn(), assignSiteSteward: jest.fn() }));
jest.mock('@/app/v2/_components/admin/SiteSheet', () => ({ SiteSheet: () => null }));
jest.mock('@/app/v2/_components/admin/BoundaryColorSheet', () => ({ BoundaryColorSheet: () => null }));
jest.mock('@/app/v2/_components/admin/pdf', () => ({ PdfSheet: () => null }));
jest.mock('@/app/v2/_components/flows/EditReport', () => ({ EditReportSheet: () => null }));
jest.mock('@/app/v2/_components/flows/ui', () => ({
  btn: {},
  inputCls: '',
  ErrorState: () => null,
  Sheet: ({ open, children, title, description }: { open: boolean; children: React.ReactNode; title: string; description?: string }) =>
    open ? (
      <div role="dialog" aria-label={title}>
        <p>{description}</p>
        {children}
      </div>
    ) : null,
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
  mockData = { 'admin:responses:Northwest': rows, 'admin:page-fields:7': [] };
});

const openSiteMenu = () => {
  render(<AdminSiteTools slug="Northwest" site={site} />);
  fireEvent.click(screen.getByRole('button', { name: 'Manage' }));
};

describe('admin site tools', () => {
  it('downloads the site reports as CSV and JSON', () => {
    openSiteMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }));
    const [name, csv, type] = (downloadFile as jest.Mock).mock.calls[0];
    expect([name, type]).toEqual(['Northwest-inspections.csv', 'text/csv']);
    expect(csv.split('\n')).toEqual([
      '"Date","Score","Steward","Naturalness Details","Active"',
      '"2026-10-01","Good","Ann","Quiet ""creek""","Yes"',
      '"","","","","No"',
    ]);
    expect(toast).toHaveBeenCalledWith('CSV downloaded: 2 reports.');

    fireEvent.click(screen.getByRole('button', { name: 'Download JSON' }));
    const [jsonName, json] = (downloadFile as jest.Mock).mock.calls[1];
    expect(jsonName).toBe('Northwest-inspections.json');
    expect(JSON.parse(json).inspections).toHaveLength(2);
  });

  it('keeps the exports off until the reports load', () => {
    mockData = {};
    openSiteMenu();
    expect(screen.getByRole('button', { name: 'Download CSV' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Data quality' })).toBeDisabled();
  });

  it('scores each report and names what is missing', () => {
    openSiteMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Data quality' }));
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

  it('saves the site links and visibility, starting from the default links', async () => {
    (updateSitePageFields as jest.Mock).mockResolvedValue({ ok: true });
    openSiteMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Links and visibility' }));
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
  });

  it('keeps the links form open when the save is refused', async () => {
    (updateSitePageFields as jest.Mock).mockResolvedValue({ ok: false, error: 'Not a valid link' });
    openSiteMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Links and visibility' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save site page' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Not a valid link');
    expect(screen.getByRole('dialog', { name: 'Links and visibility' })).toBeInTheDocument();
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

  it('archives a report after showing its impact, and shows a failure', async () => {
    (getSiteInspectionReportDeleteImpact as jest.Mock).mockResolvedValue({ answerCount: 12, attachmentCount: 2 });
    (archiveSiteInspectionReport as jest.Mock).mockRejectedValueOnce(new Error('Archive failed')).mockResolvedValueOnce(undefined);
    openReportMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Archive report' }));
    const confirm = await screen.findByRole('button', { name: /^Archive/ });
    await waitFor(() => expect(confirm).toBeEnabled());

    fireEvent.click(confirm);
    expect(await screen.findByRole('alert')).toHaveTextContent('Archive failed');
    fireEvent.click(confirm);
    await waitFor(() => expect(archiveSiteInspectionReport).toHaveBeenCalledTimes(2));
    expect(toast).toHaveBeenCalledWith(expect.stringMatching(/archived\. Restore it from Reports, Archived\.$/));
  });

  it('says when the accounts for a new owner do not load', async () => {
    (getAllUsers as jest.Mock).mockRejectedValue(new Error('down'));
    openReportMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Change report owner' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Accounts did not load. Close and try again.');
  });
});
