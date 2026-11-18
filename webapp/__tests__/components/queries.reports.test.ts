import { getAllSiteReports, getFormResponsesBySite, getFormResponsesBySiteAdmin } from '../../utils/supabase/reports';
import { getTotalInspectionCount } from '../../utils/supabase/statistics';
import {
  createClient,
  createServerSupabase,
} from '../../utils/supabase/server';

jest.mock('../../utils/supabase/server', () => ({
  createServerSupabase: jest.fn(),
  createClient: jest.fn(),
}));

type ChainableQuery = {
  data: unknown;
  error: unknown;
  select: jest.Mock;
  eq: jest.Mock;
  is: jest.Mock;
  order: jest.Mock;
  in: jest.Mock;
  range: jest.Mock;
  single: jest.Mock;
};

// A chainable query whose awaited value is the result itself, like the supabase client.
function chainableQuery(result: { data: unknown; error: unknown; count?: number }): ChainableQuery {
  const query = { ...result } as ChainableQuery;
  query.select = jest.fn(() => query);
  query.eq = jest.fn(() => query);
  query.is = jest.fn(() => query);
  query.order = jest.fn(() => query);
  query.in = jest.fn(() => query);
  query.range = jest.fn(() => query);
  query.single = jest.fn(() => query);
  return query;
}

function mockSignedIn(signedIn: boolean, role = 'steward') {
  (createClient as jest.Mock).mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: signedIn ? { id: 'caller-uuid', app_metadata: { role, authenticated: true } } : null },
        error: null,
      }),
    },
  });
}

const reportRows = [
  {
    id: 11,
    user_id: 'u1',
    inspection_no: '2026-002',
    inspection_date: '2026-09-12',
    created_at: '2026-09-12T10:00:00.000Z',
    site_id: 5,
    sites_pa: { id: 5, namesite: 'Beaver Hills', archived_at: null },
  },
  {
    id: 12,
    user_id: 'u2',
    inspection_no: '2026-001',
    inspection_date: '2026-09-01',
    created_at: '2026-09-01T10:00:00.000Z',
    site_id: 6,
    sites_pa: { id: 6, namesite: 'Duck Lake', archived_at: '2026-10-08T20:00:00.000Z' },
  },
  {
    id: 13,
    user_id: null,
    inspection_no: null,
    inspection_date: null,
    created_at: '2026-08-01T10:00:00.000Z',
    site_id: null,
    sites_pa: null,
  },
];

describe('getAllSiteReports', () => {
  const mockFrom = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockSignedIn(true);
    (createServerSupabase as jest.Mock).mockReturnValue({ from: mockFrom });
  });

  it('rejects a signed-out caller before any database query', async () => {
    mockSignedIn(false);

    await expect(getAllSiteReports()).rejects.toThrow(
      'Sign in to view inspection reports.'
    );
    expect(createServerSupabase).not.toHaveBeenCalled();
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('rejects a signed-in user an admin has not approved', async () => {
    (createClient as jest.Mock).mockResolvedValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: 'caller-uuid', app_metadata: { role: 'steward', authenticated: false } } },
          error: null,
        }),
      },
    });

    await expect(getAllSiteReports()).rejects.toThrow('Sign in to view inspection reports.');
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('returns every active report with site and submitter details (7.0.8 AT2)', async () => {
    const responsesQuery = chainableQuery({ data: reportRows, error: null });
    const peopleQuery = chainableQuery({
      data: [
        { auth_user_id: 'u1', people: { id: 42, display_name: 'Jamie Rivera' } },
        { auth_user_id: 'u2', people: { id: 43, display_name: 'Robin Chen' } },
      ],
      error: null,
    });
    mockFrom.mockImplementation((table: string) =>
      table === 'form_responses' ? responsesQuery : peopleQuery
    );

    await expect(getAllSiteReports()).resolves.toEqual([
      {
        id: 11,
        inspectionNo: '2026-002',
        inspectionDate: '2026-09-12',
        createdAt: '2026-09-12T10:00:00.000Z',
        siteId: 5,
        siteName: 'Beaver Hills',
        siteArchived: false,
        siteInactive: false,
        submitterId: 42,
        submitterName: 'Jamie Rivera',
      },
      {
        id: 12,
        inspectionNo: '2026-001',
        inspectionDate: '2026-09-01',
        createdAt: '2026-09-01T10:00:00.000Z',
        siteId: 6,
        siteName: 'Duck Lake',
        siteArchived: true,
        siteInactive: false,
        submitterId: 43,
        submitterName: 'Robin Chen',
      },
      {
        id: 13,
        inspectionNo: null,
        inspectionDate: null,
        createdAt: '2026-08-01T10:00:00.000Z',
        siteId: null,
        siteName: null,
        siteArchived: false,
        siteInactive: false,
        submitterId: null,
        submitterName: null,
      },
    ]);

    expect(mockFrom).toHaveBeenCalledWith('form_responses');
    expect(responsesQuery.eq).toHaveBeenCalledWith('is_active', true);
    expect(responsesQuery.is).toHaveBeenCalledWith('archived_at', null);
    expect(responsesQuery.order).toHaveBeenCalledWith('inspection_date', {
      ascending: false,
      nullsFirst: false,
    });
    expect(responsesQuery.order).toHaveBeenCalledWith('created_at', {
      ascending: false,
    });
    // 1.0.7: the submitter is found through the login link, so a merged-in login shows the kept person.
    expect(mockFrom).toHaveBeenCalledWith('person_logins');
    expect(peopleQuery.in).toHaveBeenCalledWith('auth_user_id', ['u1', 'u2']);
  });

  it('US 2.0.3: flags a report whose site is deactivated so it is not linked (M25)', async () => {
    const responsesQuery = chainableQuery({
      data: [{ ...reportRows[2], site_id: 7, sites_pa: { id: 7, namesite: 'Elk Island', archived_at: null, is_active: false } }],
      error: null,
    });
    mockFrom.mockReturnValue(responsesQuery);

    const [report] = await getAllSiteReports();

    expect(responsesQuery.select).toHaveBeenCalledWith(expect.stringContaining('is_active'));
    expect(report.siteName).toBe('Elk Island');
    expect(report.siteArchived).toBe(false);
    expect(report.siteInactive).toBe(true);
  });

  it('skips the submitter lookup when no report has a user', async () => {
    const responsesQuery = chainableQuery({
      data: [reportRows[2]],
      error: null,
    });
    mockFrom.mockReturnValue(responsesQuery);

    const reports = await getAllSiteReports();

    expect(reports).toHaveLength(1);
    expect(reports[0].submitterName).toBeNull();
    expect(mockFrom).toHaveBeenCalledTimes(1);
    expect(mockFrom).not.toHaveBeenCalledWith('person_logins');
  });

  it('reads past the 1000-row limit until a short page comes back', async () => {
    const page = (n: number, start: number) =>
      Array.from({ length: n }, (_, i) => ({ ...reportRows[2], id: start + i }));
    const pages = [page(1000, 0), page(1000, 1000), page(3, 2000)];
    const responsesQuery = chainableQuery({ data: null, error: null });
    responsesQuery.range = jest.fn(() => Promise.resolve({ data: pages.shift(), error: null }));
    mockFrom.mockReturnValue(responsesQuery);

    const reports = await getAllSiteReports();

    expect(reports).toHaveLength(2003);
    expect(reports[2002].id).toBe(2002);
    expect(responsesQuery.range).toHaveBeenNthCalledWith(1, 0, 999);
    expect(responsesQuery.range).toHaveBeenNthCalledWith(2, 1000, 1999);
    expect(responsesQuery.range).toHaveBeenNthCalledWith(3, 2000, 2999);
    // A stable tie-breaker so no report is skipped or repeated between pages.
    expect(responsesQuery.order).toHaveBeenCalledWith('id', { ascending: false });
  });

  it('returns the database error when the report query fails', async () => {
    mockFrom.mockReturnValue(
      chainableQuery({ data: null, error: { message: 'Reports query failed' } })
    );

    await expect(getAllSiteReports()).rejects.toThrow('Reports query failed');
  });

  it('returns the database error when the submitter lookup fails', async () => {
    const responsesQuery = chainableQuery({ data: [reportRows[0]], error: null });
    const peopleQuery = chainableQuery({
      data: null,
      error: { message: 'People query failed' },
    });
    mockFrom.mockImplementation((table: string) =>
      table === 'form_responses' ? responsesQuery : peopleQuery
    );

    await expect(getAllSiteReports()).rejects.toThrow('People query failed');
  });
});

describe('report count scopes (#370)', () => {
  it('counts all non-archived reports for both site lists and the dashboard', async () => {
    mockSignedIn(true);
    const query = chainableQuery({ data: null, error: null, count: 52 });
    (createServerSupabase as jest.Mock).mockReturnValue({ from: jest.fn(() => query) });

    await expect(getTotalInspectionCount()).resolves.toBe(52);
    expect(query.select).toHaveBeenCalledWith('*', { count: 'exact', head: true });
    expect(query.is).toHaveBeenCalledTimes(1);
    expect(query.is).toHaveBeenCalledWith('archived_at', null);
    expect(query.eq).not.toHaveBeenCalled();
  });

  it('matches the active reports on both site detail pages past the row limit', async () => {
    const active = Array.from({ length: 1001 }, (_, index) => ({
      ...reportRows[0], id: 1001 - index, is_active: true, answers: [],
    }));
    const disabled = { ...active[0], id: 1002, is_active: false };
    const site = chainableQuery({ data: { id: 5 }, error: null });
    const questions = chainableQuery({ data: [], error: null });
    const adminReports = chainableQuery({ data: null, error: null });
    adminReports.range
      .mockResolvedValueOnce({ data: [disabled, ...active.slice(0, 999)], error: null })
      .mockResolvedValueOnce({ data: active.slice(999), error: null });
    const stewardReports = chainableQuery({ data: null, error: null });
    stewardReports.range
      .mockResolvedValueOnce({ data: active.slice(0, 1000), error: null })
      .mockResolvedValueOnce({ data: active.slice(1000), error: null });
    let responses = adminReports;
    const from = jest.fn((table: string) => {
      if (table === 'sites_pa') return site;
      if (table === 'questions') return questions;
      return responses;
    });
    (createServerSupabase as jest.Mock).mockReturnValue({ from });

    mockSignedIn(true, 'admin');
    const admin = await getFormResponsesBySiteAdmin('Beaver Hills');
    mockSignedIn(true);
    responses = stewardReports;
    const steward = await getFormResponsesBySite('Beaver Hills');

    expect(admin.filter((report) => report.is_active).map((report) => report.id))
      .toEqual(steward.map((report) => report.id));
    expect(steward).toHaveLength(1001);
    expect(admin.filter((report) => !report.is_active).map((report) => report.id)).toEqual([1002]);
    expect(adminReports.range).toHaveBeenNthCalledWith(2, 1000, 1999);
    expect(adminReports.order).toHaveBeenCalledWith('id', { ascending: false });
    expect(adminReports.eq).toHaveBeenCalledWith('site_id', 5);
    expect(adminReports.is).toHaveBeenCalledWith('archived_at', null);
    expect(stewardReports.eq).toHaveBeenCalledWith('is_active', true);
    expect(stewardReports.is).toHaveBeenCalledWith('archived_at', null);
  });
});
