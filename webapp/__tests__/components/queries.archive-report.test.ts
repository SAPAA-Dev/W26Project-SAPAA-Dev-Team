import {
  archiveSiteInspectionReport,
  getArchivedSiteInspectionReports,
  getSiteInspectionReportDeleteImpact,
  permanentlyDeleteSiteInspectionReport,
  restoreSiteInspectionReport,
  setFormResponseActive,
  type SiteInspectionReportDeleteImpact,
} from '../../utils/supabase/reports';
import { deleteObjectsByKeys } from '../../utils/media/s3Delete';
import { createClient, createServerSupabase } from '../../utils/supabase/server';

jest.mock('../../utils/supabase/server', () => ({
  createServerSupabase: jest.fn(),
  createClient: jest.fn(),
}));

jest.mock('../../utils/media/s3Delete', () => ({
  deleteObjectsByKeys: jest.fn(),
}));

const impact: SiteInspectionReportDeleteImpact = {
  responseId: 41,
  inspectionNo: '2026-041',
  inspectionDate: '2026-10-08',
  siteName: 'Duck Lake',
  answerCount: 18,
  attachmentCount: 2,
};

function mockCaller(role: string | null, approved = true) {
  const user = role === null
    ? null
    : { id: 'caller-uuid', app_metadata: { role, authenticated: approved } };
  (createClient as jest.Mock).mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }),
    },
  });
}

describe('Site Inspection Report archive queries (US 7.0.8)', () => {
  const mockRpc = jest.fn();
  const mockFrom = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockCaller('admin');
    (createServerSupabase as jest.Mock).mockReturnValue({
      rpc: mockRpc,
      from: mockFrom,
    });
    (deleteObjectsByKeys as jest.Mock).mockResolvedValue(undefined);
  });

  it.each([
    ['a steward', 'steward', true],
    ['an unapproved admin', 'admin', false],
    ['a signed-out caller', null, true],
  ])('rejects %s before a privileged client is created (7.0.8 AT4)', async (_label, role, approved) => {
    mockCaller(role, approved);

    await expect(archiveSiteInspectionReport(41)).rejects.toThrow(
      'Only approved admins can manage reports.'
    );
    await expect(restoreSiteInspectionReport(41)).rejects.toThrow(
      'Only approved admins can manage reports.'
    );
    await expect(permanentlyDeleteSiteInspectionReport(41)).rejects.toThrow(
      'Only approved admins can manage reports.'
    );
    await expect(getArchivedSiteInspectionReports()).rejects.toThrow(
      'Only approved admins can manage reports.'
    );
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it.each([0, -1, 1.5, Number.NaN])(
    'rejects invalid report ID %s before an RPC call',
    async (responseId) => {
      await expect(archiveSiteInspectionReport(responseId)).rejects.toThrow(
        'A valid report ID is required.'
      );
      expect(mockRpc).not.toHaveBeenCalled();
    }
  );

  it('gets the confirmation counts (7.0.8 AT1)', async () => {
    mockRpc.mockResolvedValue({ data: impact, error: null });

    await expect(getSiteInspectionReportDeleteImpact(41)).resolves.toEqual(impact);
    expect(mockRpc).toHaveBeenCalledWith(
      'get_site_inspection_report_delete_impact',
      { p_response_id: 41 }
    );
  });

  it('archives and restores the report through separate RPCs', async () => {
    mockRpc
      .mockResolvedValueOnce({
        data: { responseId: 41, archivedAt: '2026-10-09T10:00:00.000Z' },
        error: null,
      })
      .mockResolvedValueOnce({ data: { responseId: 41 }, error: null });

    await expect(archiveSiteInspectionReport(41)).resolves.toEqual({
      responseId: 41,
      archivedAt: '2026-10-09T10:00:00.000Z',
    });
    await expect(restoreSiteInspectionReport(41)).resolves.toEqual({ responseId: 41 });
    expect(mockRpc).toHaveBeenNthCalledWith(1, 'archive_site_inspection_report', {
      p_response_id: 41,
      p_reason: null,
      p_archived_by: 'caller-uuid',
    });
    expect(mockRpc).toHaveBeenNthCalledWith(2, 'restore_site_inspection_report', {
      p_response_id: 41,
    });
  });

  it('(F019a AT1) submits the reason and verified author in the archive transaction', async () => {
    const result = { responseId: 41, archivedAt: '2026-11-23T18:00:00Z' };
    mockRpc.mockResolvedValue({ data: result, error: null });

    await expect(archiveSiteInspectionReport(41, '  Duplicate report.\nKeep report 42.  ')).resolves.toEqual(result);
    expect(mockRpc).toHaveBeenCalledWith('archive_site_inspection_report', {
      p_response_id: 41,
      p_reason: 'Duplicate report.\nKeep report 42.',
      p_archived_by: 'caller-uuid',
    });
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it.each([undefined, null, '', ' \n\t '])('(F019a AT1) permits an absent or blank reason: %s', async (reason) => {
    mockRpc.mockResolvedValue({ data: { responseId: 41, archivedAt: '2026-11-23T18:00:00Z' }, error: null });

    await expect(archiveSiteInspectionReport(41, reason)).resolves.toHaveProperty('responseId', 41);
    expect(mockRpc).toHaveBeenCalledWith('archive_site_inspection_report', {
      p_response_id: 41, p_reason: null, p_archived_by: 'caller-uuid',
    });
  });

  it.each([42, {}, ['reason'], 'x'.repeat(2001)])('(F019a AT1) rejects invalid reason %p before a database write', async (reason) => {
    await expect(archiveSiteInspectionReport(41, reason as string)).rejects.toThrow(/archive reason must/);
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('(F019a AT1) counts characters, not UTF-16 units, against the 2,000 limit', async () => {
    mockRpc.mockResolvedValue({ data: { responseId: 41, archivedAt: '2026-11-23T18:00:00Z' }, error: null });
    const emoji2000 = '😀'.repeat(2000);

    await expect(archiveSiteInspectionReport(41, emoji2000)).resolves.toHaveProperty('responseId', 41);
    await expect(archiveSiteInspectionReport(41, emoji2000 + '😀')).rejects.toThrow(/archive reason must/);
  });

  it.each([
    { data: null, error: { message: 'Archive failed' } },
    { data: null, error: null },
  ])('(F019a AT3) reports an archive failure and makes no separate note write: %p', async (result) => {
    mockRpc.mockResolvedValue(result);

    await expect(archiveSiteInspectionReport(41, 'Duplicate')).rejects.toThrow();
    expect(mockRpc).toHaveBeenCalledTimes(1);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it.each([
    ['steward', true], ['admin', false], [null, true],
  ])('(F019a AT4) denies note submission and read for role %s, approved %s', async (role, approved) => {
    mockCaller(role, approved);

    await expect(archiveSiteInspectionReport(41, 'Private reason')).rejects.toThrow('Only approved admins');
    await expect(getArchivedSiteInspectionReports()).rejects.toThrow('Only approved admins');
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('(F019a AT4) refuses an Admin role supplied through user metadata', async () => {
    (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: jest.fn().mockResolvedValue({
      data: { user: { id: 'caller-uuid', app_metadata: { role: 'steward', authenticated: true }, user_metadata: { role: 'admin' } } },
      error: null,
    }) } });

    await expect(archiveSiteInspectionReport(41, 'Private reason')).rejects.toThrow('Only approved admins');
    await expect(getArchivedSiteInspectionReports()).rejects.toThrow('Only approved admins');
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('refuses a steward archive with no database call, so the report stays listed (7.0.8 AT2)', async () => {
    mockCaller('steward');

    await expect(archiveSiteInspectionReport(41)).rejects.toThrow('Only approved admins can manage reports.');
    expect(mockRpc).not.toHaveBeenCalled();
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it.each([
    ['does not exist', 'Site Inspection Report 41 does not exist'],
    ['is already archived', 'Site Inspection Report 41 is already archived'],
  ])('returns the database error when the report %s (7.0.8 AT2)', async (_label, message) => {
    mockRpc.mockResolvedValue({ data: null, error: { message } });

    await expect(archiveSiteInspectionReport(41)).rejects.toThrow(message);
  });

  it.each([
    ['does not exist', 'Site Inspection Report 41 does not exist'],
    ['is not archived', 'Site Inspection Report 41 must be archived before it can be permanently deleted'],
  ])('removes no images when the report %s (7.0.8 AT3)', async (_label, message) => {
    mockRpc.mockResolvedValue({ data: null, error: { message } });

    await expect(permanentlyDeleteSiteInspectionReport(41)).rejects.toThrow(message);
    expect(deleteObjectsByKeys).not.toHaveBeenCalled();
  });

  it('refuses a steward delete before any images are removed (7.0.8 AT3)', async () => {
    mockCaller('steward');

    await expect(permanentlyDeleteSiteInspectionReport(41)).rejects.toThrow('Only approved admins can manage reports.');
    expect(mockRpc).not.toHaveBeenCalled();
    expect(deleteObjectsByKeys).not.toHaveBeenCalled();
  });

  it('keeps the S3 files of a deactivated or archived report (7.0.5 AT4)', async () => {
    const mockIs = jest.fn().mockResolvedValue({ error: null });
    const mockUpdate = jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({ is: mockIs }),
    });
    mockFrom.mockReturnValue({ update: mockUpdate });
    mockRpc.mockResolvedValue({
      data: { responseId: 41, archivedAt: '2026-10-09T10:00:00.000Z' },
      error: null,
    });

    await setFormResponseActive(41, false);
    await archiveSiteInspectionReport(41);

    expect(mockFrom).toHaveBeenCalledTimes(1);
    expect(mockFrom).toHaveBeenCalledWith('form_responses');
    expect(mockUpdate).toHaveBeenCalledWith({ is_active: false });
    expect(mockRpc).toHaveBeenCalledTimes(1);
    expect(mockRpc).toHaveBeenCalledWith('archive_site_inspection_report', {
      p_response_id: 41, p_reason: null, p_archived_by: 'caller-uuid',
    });
    expect(deleteObjectsByKeys).not.toHaveBeenCalled();
  });

  it('permanently deletes an archived report and then removes its S3 objects (7.0.8 AT3)', async () => {
    mockRpc.mockResolvedValue({
      data: { ...impact, storageKeys: ['sir/one.jpg', 'sir/two.jpg'] },
      error: null,
    });

    await expect(permanentlyDeleteSiteInspectionReport(41)).resolves.toEqual({
      impact,
      storageCleanupComplete: true,
    });
    expect(mockRpc).toHaveBeenCalledWith('permanently_delete_site_inspection_report', {
      p_response_id: 41,
    });
    expect(deleteObjectsByKeys).toHaveBeenCalledWith(['sir/one.jpg', 'sir/two.jpg']);
  });

  it('reports incomplete storage cleanup after the database deletion succeeds', async () => {
    mockRpc.mockResolvedValue({
      data: { ...impact, storageKeys: ['sir/one.jpg'] },
      error: null,
    });
    (deleteObjectsByKeys as jest.Mock).mockRejectedValue(new Error('S3 unavailable'));
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(permanentlyDeleteSiteInspectionReport(41)).resolves.toEqual({
      impact,
      storageCleanupComplete: false,
    });
    consoleError.mockRestore();
  });

  it('does not delete S3 objects when the database transaction fails (7.0.8 AT5)', async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: { message: 'Report must be archived first' },
    });

    await expect(permanentlyDeleteSiteInspectionReport(41)).rejects.toThrow(
      'Report must be archived first'
    );
    expect(deleteObjectsByKeys).not.toHaveBeenCalled();
  });

  it.each([
    ['current reason', '2026-10-09T10:00:00.000Z', {
      reason: 'Duplicate report', authorName: 'Taylor Admin', archivedAt: '2026-10-09T10:00:00.000Z',
    }],
    ['reason from an earlier archive', '2026-10-08T10:00:00.000Z', null],
  ])('(F019a AT2) reads saved details with the site and submitter: %s', async (_label, noteTime, archiveNote) => {
    const reportQuery = {
      select: jest.fn().mockReturnThis(),
      not: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      // #631: the archive list is read through fetchAll, one .range() page at a time.
      range: jest.fn().mockResolvedValue({
        data: [{
          id: 41,
          user_id: 'user-1',
          inspection_no: '2026-041',
          inspection_date: '2026-10-08',
          created_at: '2026-10-08T18:00:00.000Z',
          is_active: false,
          archived_at: '2026-10-09T10:00:00.000Z',
          site_id: 7,
          sites_pa: { id: 7, namesite: 'Duck Lake' },
          report_archive_notes: [{ reason: 'Duplicate report', author_name: 'Taylor Admin', archived_at: noteTime }],
        }],
        error: null,
      }),
    };
    const peopleQuery = {
      select: jest.fn().mockReturnThis(),
      in: jest.fn().mockResolvedValue({
        data: [{ auth_user_id: 'user-1', people: { id: 12, display_name: 'Alex Steward' } }],
        error: null,
      }),
    };
    mockFrom.mockImplementation((table: string) =>
      table === 'form_responses' ? reportQuery : peopleQuery
    );

    await expect(getArchivedSiteInspectionReports()).resolves.toEqual([{
      id: 41,
      inspectionNo: '2026-041',
      inspectionDate: '2026-10-08',
      createdAt: '2026-10-08T18:00:00.000Z',
      isActive: false,
      archivedAt: '2026-10-09T10:00:00.000Z',
      archiveNote,
      siteId: 7,
      siteName: 'Duck Lake',
      submitterId: 12,
      submitterName: 'Alex Steward',
    }]);
    expect(reportQuery.not).toHaveBeenCalledWith('archived_at', 'is', null);
    expect(reportQuery.order).toHaveBeenCalledWith('archived_at', { ascending: false });
    expect(reportQuery.order).toHaveBeenCalledWith('id', { ascending: false });
    expect(reportQuery.range).toHaveBeenCalledWith(0, 999);
  });

  it('(F019a AT2) reports a failed archive read instead of showing missing details', async () => {
    const query = {
      select: jest.fn().mockReturnThis(), not: jest.fn().mockReturnThis(), order: jest.fn().mockReturnThis(),
      range: jest.fn().mockResolvedValue({ data: null, error: { message: 'Archive read failed' } }),
    };
    mockFrom.mockReturnValue(query);
    await expect(getArchivedSiteInspectionReports()).rejects.toThrow('Archive read failed');
  });

  const submitterIds = Array.from({ length: 101 }, (_, index) =>
    `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`
  );

  function mockArchivedSubmitters(userIds: Array<string | null>) {
    const rows = userIds.map((userId, index) => ({
      id: userIds.length - index,
      user_id: userId,
      archived_at: '2026-10-09T10:00:00.000Z',
    }));
    const reportsQuery = Object.assign(Promise.resolve({ data: rows, error: null }), {
      select: jest.fn().mockReturnThis(),
      not: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn().mockImplementation(async (from: number, to: number) => ({
        data: rows.slice(from, to + 1), error: null,
      })),
    });
    const peopleQuery = { select: jest.fn().mockReturnThis(), in: jest.fn() };
    mockFrom.mockImplementation((table: string) => {
      if (table === 'form_responses') return reportsQuery;
      if (table === 'person_logins') return peopleQuery;
      throw new Error(`Unexpected table: ${table}`);
    });
    return peopleQuery;
  }

  it('(#631, F019a AT2) batches distinct login IDs and keeps archived reports without a match', async () => {
    const peopleQuery = mockArchivedSubmitters([...submitterIds, submitterIds[0], null]);
    peopleQuery.in
      .mockResolvedValueOnce({ data: [{ auth_user_id: submitterIds[0], people: { id: 12, display_name: 'First steward' } }], error: null })
      .mockResolvedValueOnce({ data: [{ auth_user_id: submitterIds[100], people: { id: 98, display_name: 'Last steward' } }], error: null });

    const reports = await getArchivedSiteInspectionReports();

    expect(peopleQuery.select.mock.calls).toEqual([
      ['auth_user_id, people(id, display_name)'], ['auth_user_id, people(id, display_name)'],
    ]);
    expect(peopleQuery.in.mock.calls).toEqual([
      ['auth_user_id', submitterIds.slice(0, 100)], ['auth_user_id', submitterIds.slice(100)],
    ]);
    expect(reports).toHaveLength(103);
    expect(reports[0]).toMatchObject({ id: 103, submitterId: 12, submitterName: 'First steward' });
    expect(reports[1]).toMatchObject({ id: 102, submitterId: null, submitterName: null });
    expect(reports[100]).toMatchObject({ id: 3, submitterId: 98, submitterName: 'Last steward' });
    expect(reports[101]).toMatchObject({ id: 2, submitterId: 12, submitterName: 'First steward' });
    expect(reports[102]).toMatchObject({ id: 1, submitterId: null, submitterName: null });
  });

  it('(#631, F019a AT2) skips the login lookup when no report has a submitter ID', async () => {
    mockArchivedSubmitters([null]);

    await expect(getArchivedSiteInspectionReports()).resolves.toEqual([
      expect.objectContaining({ id: 1, submitterId: null, submitterName: null }),
    ]);
    expect(mockFrom.mock.calls).toEqual([['form_responses']]);
  });

  it('(#631, F019a AT2) rejects the archive read if a later login batch fails', async () => {
    const peopleQuery = mockArchivedSubmitters(submitterIds);
    peopleQuery.in
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'Submitter read unavailable' } });

    await expect(getArchivedSiteInspectionReports()).rejects.toThrow('Submitter read unavailable');
    expect(peopleQuery.in).toHaveBeenCalledTimes(2);
  });

  it('(#631, F019a AT2) reads across multiple 1,000-row pages until a short page stops fetchAll', async () => {
    const pagedIds = Array.from({ length: 1001 }, (_, index) => (index < 101 ? submitterIds[index] : null));
    const peopleQuery = mockArchivedSubmitters(pagedIds);
    peopleQuery.in.mockResolvedValue({ data: [], error: null });

    const reports = await getArchivedSiteInspectionReports();

    expect(reports).toHaveLength(1001);
    const reportsQuery = mockFrom.mock.results[0]?.value;
    expect(reportsQuery.range.mock.calls).toEqual([[0, 999], [1000, 1999]]);
    expect(peopleQuery.in).toHaveBeenCalledTimes(2);
  });
});