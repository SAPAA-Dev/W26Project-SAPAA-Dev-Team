const mockCreateClient = jest.fn();
const mockDownload = jest.fn();
const mockRemove = jest.fn();
const mockInsert = jest.fn();
const mockInsertSelect = jest.fn();
const mockInsertSingle = jest.fn();
const mockTableFrom = jest.fn();
const mockVisitMaybeSingle = jest.fn();
const mockSiteMaybeSingle = jest.fn();
// #624: before it removes a refused file, saveGpxTrack counts the gpx_tracks rows that use that path.
const mockTracksSelect = jest.fn();
const mockSavedCountEq = jest.fn();

const VISIT_ID = 11;
const visitChain = {
  select: jest.fn(),
  eq: jest.fn(),
  is: jest.fn(),
  maybeSingle: mockVisitMaybeSingle,
};
visitChain.select.mockReturnValue(visitChain);
visitChain.eq.mockReturnValue(visitChain);
visitChain.is.mockReturnValue(visitChain);

const siteChain = {
  select: jest.fn(),
  eq: jest.fn(),
  is: jest.fn(),
  or: jest.fn(),
  maybeSingle: mockSiteMaybeSingle,
};
for (const method of ['select', 'eq', 'is', 'or'] as const) siteChain[method].mockReturnValue(siteChain);

const mockServiceClient = {
  storage: {
    from: () => ({ download: mockDownload, remove: mockRemove }),
  },
  from: mockTableFrom,
};

jest.mock('../../utils/supabase/server', () => ({
  createClient: (...args: unknown[]) => mockCreateClient(...args),
  createServerSupabase: () => mockServiceClient,
}));

import { saveGpxTrack } from '../../utils/gpx-track-actions';

const VALID_PATH = 'caller-id/upload-1/site-visit.gpx';

const VALID_GPX = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="test" xmlns="http://www.topografix.com/GPX/1/1">
  <trk><trkseg>
    <trkpt lat="53.5461" lon="-113.4938"/>
    <trkpt lat="53.5560" lon="-113.5010"/>
  </trkseg></trk>
</gpx>`;

// jsdom has no TextEncoder, and the test files are ASCII.
function encode(text: string): Uint8Array {
  return Uint8Array.from(text, (character) => character.charCodeAt(0));
}

function mockCaller(role: string | null, authenticated = true) {
  const user =
    role === null
      ? null
      : { id: 'caller-id', app_metadata: { role, authenticated } };
  mockCreateClient.mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user }, error: role === null ? { message: 'no session' } : null }),
    },
  });
}

function mockDownloadOk(bytes: Uint8Array) {
  mockDownload.mockResolvedValue({
    data: { arrayBuffer: async () => bytes.buffer },
    error: null,
  });
}

function mockInsertOk(id = 42) {
  mockInsertSingle.mockResolvedValue({ data: { id }, error: null });
}

beforeEach(() => {
  jest.clearAllMocks();
  visitChain.select.mockReturnValue(visitChain);
  visitChain.eq.mockReturnValue(visitChain);
  visitChain.is.mockReturnValue(visitChain);
  for (const method of ['select', 'eq', 'is', 'or'] as const) siteChain[method].mockReturnValue(siteChain);
  mockVisitMaybeSingle.mockResolvedValue({ data: { id: VISIT_ID }, error: null });
  mockSiteMaybeSingle.mockResolvedValue({ data: { id: 7 }, error: null });
  mockTableFrom.mockImplementation((table: string) => {
    if (table === 'form_responses') return visitChain;
    if (table === 'sites_pa') return siteChain;
    return { insert: mockInsert, select: mockTracksSelect };
  });
  mockTracksSelect.mockImplementation((_columns: string, options?: { head?: boolean }) =>
    options?.head ? { eq: mockSavedCountEq } : {});
  mockSavedCountEq.mockResolvedValue({ count: 0, error: null });
  mockInsert.mockImplementation(() => ({ select: mockInsertSelect }));
  mockInsertSelect.mockImplementation(() => ({ single: mockInsertSingle }));
  mockInsertOk();
  mockRemove.mockResolvedValue({ error: null });
  mockDownloadOk(encode(VALID_GPX));
});

describe('saveGpxTrack (US 2.0.9)', () => {
  it('saves a valid track for an approved steward and links it to the site and the account (AT1) (#636)', async () => {
    mockCaller('steward');

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: true, trackId: 42, trackPointCount: 2 });
    expect(mockTableFrom).toHaveBeenCalledWith('gpx_tracks');
    expect(mockInsert).toHaveBeenCalledWith({
      site_id: 7,
      user_id: 'caller-id',
      form_response_id: VISIT_ID,
      storage_path: VALID_PATH,
      original_file_name: 'site-visit.gpx',
      track_point_count: 2,
      // #636: the map line is saved with the row, as [longitude, latitude] pairs.
      map_line: [[-113.4938, 53.5461], [-113.501, 53.556]],
    });
    // The visit must be current, active and on the same site (#334 AT2).
    expect(visitChain.eq).toHaveBeenCalledWith('id', VISIT_ID);
    expect(visitChain.eq).toHaveBeenCalledWith('site_id', 7);
    expect(visitChain.eq).toHaveBeenCalledWith('is_active', true);
    expect(visitChain.is).toHaveBeenCalledWith('archived_at', null);
    // A saved file is kept in the bucket for read-back (AT4), not removed.
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('also saves for an approved admin (AT1)', async () => {
    mockCaller('admin');

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result.success).toBe(true);
  });

  it.each([
    ['a caller with no session', null],
    ['a steward who is not approved yet', 'steward-unknown'],
    ['a role that cannot upload', 'viewer'],
  ])('refuses %s and touches neither storage nor the table', async (_label, roleCase) => {
    if (roleCase === null) {
      mockCaller(null);
    } else if (roleCase === 'steward-unknown') {
      mockCaller('steward', false);
    } else {
      mockCaller('viewer');
    }

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({
      success: false,
      error: 'Sign in with an approved steward or admin account to upload a GPX track.',
    });
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('refuses a file without the .gpx extension (AT2)', async () => {
    mockCaller('steward');

    const result = await saveGpxTrack(7, VALID_PATH, 'notes.txt', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'Only .gpx files are accepted.' });
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it.each([
    ['a key with a bucket-name prefix', 'gpx-tracks/caller-id/upload-1/visit.gpx'],
    ['a parent traversal segment', 'caller-id/../visit.gpx'],
    ['a current-directory segment', 'caller-id/./visit.gpx'],
    ['a file that is not GPX', 'caller-id/upload-1/visit.txt'],
    ['a key without an upload folder', 'caller-id/visit.gpx'],
    ['a key with only a file name', 'visit.gpx'],
    ['an empty path', ''],
  ])('refuses %s before any storage call', async (_label, path) => {
    mockCaller('steward');

    const result = await saveGpxTrack(7, path, 'visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The upload path is not valid.' });
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('accepts a file name that only holds two dots, like visit..gpx', async () => {
    mockCaller('steward');

    const result = await saveGpxTrack(7, 'caller-id/upload-1/visit..gpx', 'visit..gpx', VISIT_ID);

    expect(result.success).toBe(true);
    expect(mockInsert).toHaveBeenCalledTimes(1);
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('refuses a staged object that belongs to another user, before any storage call', async () => {
    mockCaller('steward');

    const result = await saveGpxTrack(
      7,
      'someone-else/upload-1/site-visit.gpx',
      'site-visit.gpx',
      VISIT_ID
    );

    expect(result).toEqual({
      success: false,
      error: 'The uploaded file does not belong to your account.',
    });
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('sanitizes and caps the stored file name', async () => {
    mockCaller('steward');
    const longName = `${'a'.repeat(150)} ${'b'.repeat(70)}.gpx`;

    const result = await saveGpxTrack(7, VALID_PATH, longName, VISIT_ID);

    expect(result.success).toBe(true);
    const insertedRow = mockInsert.mock.calls[0][0] as { original_file_name: string };
    expect(insertedRow.original_file_name.length).toBe(200);
    expect(insertedRow.original_file_name.endsWith('___.gpx')).toBe(true);
    expect(insertedRow.original_file_name).toMatch(/^[A-Za-z0-9._-]+$/);
  });

  it('keeps a stored file name of exactly the cap without the marker', async () => {
    mockCaller('steward');
    const exactName = `${'a'.repeat(196)}.gpx`;

    const result = await saveGpxTrack(7, VALID_PATH, exactName, VISIT_ID);

    expect(result.success).toBe(true);
    const insertedRow = mockInsert.mock.calls[0][0] as { original_file_name: string };
    expect(insertedRow.original_file_name).toBe(exactName);
  });

  it('cuts a stored file name one character over the cap with the marker', async () => {
    mockCaller('steward');
    const overName = `${'a'.repeat(197)}.gpx`;

    const result = await saveGpxTrack(7, VALID_PATH, overName, VISIT_ID);

    expect(result.success).toBe(true);
    const insertedRow = mockInsert.mock.calls[0][0] as { original_file_name: string };
    expect(insertedRow.original_file_name.length).toBe(200);
    expect(insertedRow.original_file_name.endsWith('___.gpx')).toBe(true);
  });

  it('refuses a non-string file name without touching storage', async () => {
    mockCaller('steward');

    const result = await saveGpxTrack(7, VALID_PATH, undefined as unknown as string, VISIT_ID);

    expect(result).toEqual({ success: false, error: 'Only .gpx files are accepted.' });
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('refuses a non-string storage path without touching storage', async () => {
    mockCaller('steward');

    const result = await saveGpxTrack(7, undefined as unknown as string, 'visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The upload path is not valid.' });
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('refuses a file that is not valid GPX and saves nothing (AT3)', async () => {
    mockCaller('steward');
    mockDownloadOk(encode('this is not xml at all'));

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The file is not a valid GPX track.' });
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRemove).toHaveBeenCalledWith([VALID_PATH]);
  });

  it('refuses a valid GPX file with no track points and saves nothing (AT3)', async () => {
    mockCaller('steward');
    mockDownloadOk(encode('<gpx><wpt lat="1" lon="2"/></gpx>'));

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The GPX file has no track points.' });
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRemove).toHaveBeenCalledWith([VALID_PATH]);
  });

  it('refuses a file larger than 50 MB and names the limit (AT5)', async () => {
    mockCaller('steward');
    mockDownloadOk(new Uint8Array(50 * 1024 * 1024 + 1));

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The file is larger than 50 MB.' });
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRemove).toHaveBeenCalledWith([VALID_PATH]);
  });

  it('removes the staged object and hides the database text when the insert fails', async () => {
    mockCaller('steward');
    mockInsertSingle.mockResolvedValue({ data: null, error: { message: 'new row violates policy' } });

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The track could not be saved. Try again.' });
    expect(mockRemove).toHaveBeenCalledWith([VALID_PATH]);
  });

  it('removes the staged object when the download fails', async () => {
    mockCaller('steward');
    mockDownload.mockResolvedValue({ data: null, error: { message: 'not found' } });

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result.success).toBe(false);
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRemove).toHaveBeenCalledWith([VALID_PATH]);
  });

  it('saves every file of a bulk upload on its own (AT6)', async () => {
    mockCaller('steward');

    const first = await saveGpxTrack(
      7,
      'caller-id/upload-1/morning.gpx',
      'morning.gpx',
      VISIT_ID
    );
    const second = await saveGpxTrack(
      7,
      'caller-id/upload-2/afternoon.gpx',
      'afternoon.gpx',
      VISIT_ID
    );

    expect(first).toEqual({ success: true, trackId: 42, trackPointCount: 2 });
    expect(second).toEqual({ success: true, trackId: 42, trackPointCount: 2 });
    expect(mockInsert).toHaveBeenCalledTimes(2);
    expect(mockInsert.mock.calls[0][0]).toMatchObject({ original_file_name: 'morning.gpx' });
    expect(mockInsert.mock.calls[1][0]).toMatchObject({ original_file_name: 'afternoon.gpx' });
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('(F004 #334 AT2) refuses a track with no visit and removes the staged file', async () => {
    mockCaller('steward');

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', 0);

    expect(result).toEqual({ success: false, error: 'Choose the visit this track belongs to.' });
    expect(mockVisitMaybeSingle).not.toHaveBeenCalled();
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
    // #624: no saved row uses the path, so the staged file goes.
    expect(mockTracksSelect).toHaveBeenCalledWith('id', { count: 'exact', head: true });
    expect(mockSavedCountEq).toHaveBeenCalledWith('storage_path', VALID_PATH);
    expect(mockRemove).toHaveBeenCalledWith([VALID_PATH]);
  });

  it('(#624) keeps the file when a refused retry names a path that a saved track already uses', async () => {
    mockCaller('steward');
    mockVisitMaybeSingle.mockResolvedValue({ data: null, error: null });
    mockSavedCountEq.mockResolvedValue({ count: 1, error: null });

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({
      success: false,
      error: 'The selected visit was not found on this site. Choose another visit.',
    });
    expect(mockSavedCountEq).toHaveBeenCalledWith('storage_path', VALID_PATH);
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('(#624) keeps the file of a refused save when the saved-track count fails or throws', async () => {
    mockCaller('steward');
    mockVisitMaybeSingle.mockResolvedValue({ data: null, error: null });
    mockSavedCountEq.mockResolvedValueOnce({ count: null, error: { message: 'timeout' } });
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);
    expect(result.success).toBe(false);
    expect(mockRemove).not.toHaveBeenCalled();

    mockSavedCountEq.mockRejectedValueOnce(new Error('network down'));
    const rejectedResult = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);
    expect(rejectedResult.success).toBe(false);
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('(#624) keeps the staged file when another save for the same path is still in progress', async () => {
    mockCaller('steward');
    let finishInsert: (value: { data: { id: number } | null; error: null }) => void = () => {};
    mockInsertSingle.mockReturnValueOnce(new Promise((resolve) => { finishInsert = resolve; }));

    const validSave = saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);
    const invalidSave = saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', 0);

    await expect(invalidSave).resolves.toMatchObject({ success: false });
    expect(mockRemove).not.toHaveBeenCalled();

    finishInsert({ data: { id: 42 }, error: null });
    await expect(validSave).resolves.toEqual({ success: true, trackId: 42, trackPointCount: 2 });
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('(F004 #334 AT2) refuses a visit that is not a current report of this site', async () => {
    mockCaller('steward');
    mockVisitMaybeSingle.mockResolvedValue({ data: null, error: null });

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({
      success: false,
      error: 'The selected visit was not found on this site. Choose another visit.',
    });
    expect(mockVisitMaybeSingle).toHaveBeenCalledTimes(1);
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRemove).toHaveBeenCalledWith([VALID_PATH]);
  });

  it('(F004 #334 AT2) refuses the track when the visit check fails', async () => {
    mockCaller('steward');
    mockVisitMaybeSingle.mockResolvedValue({ data: null, error: { message: 'relation missing' } });
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The track could not be saved. Try again.' });
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRemove).toHaveBeenCalledWith([VALID_PATH]);
  });
  it('(#334) refuses an archived or inactive site for a steward and removes the staged file', async () => {
    mockCaller('steward');
    mockSiteMaybeSingle.mockResolvedValue({ data: null, error: null });

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The selected site was not found.' });
    expect(siteChain.eq).toHaveBeenCalledWith('id', 7);
    expect(siteChain.is).toHaveBeenCalledWith('archived_at', null);
    expect(siteChain.or).toHaveBeenCalledWith('is_active.eq.true,is_active.is.null');
    expect(mockVisitMaybeSingle).not.toHaveBeenCalled();
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRemove).toHaveBeenCalledWith([VALID_PATH]);
  });

  it('(#334) lets an admin save to an inactive site, but not an archived one', async () => {
    mockCaller('admin');

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result.success).toBe(true);
    expect(siteChain.is).toHaveBeenCalledWith('archived_at', null);
    expect(siteChain.or).not.toHaveBeenCalled();
  });

  it('(#334) refuses the track when the site check fails', async () => {
    mockCaller('steward');
    mockSiteMaybeSingle.mockResolvedValue({ data: null, error: { message: 'relation missing' } });
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The track could not be saved. Try again.' });
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRemove).toHaveBeenCalledWith([VALID_PATH]);
  });
});

describe('saveGpxTrack retried save (#426 F51)', () => {
  const DUPLICATE_PATH_ERROR = {
    code: '23505',
    message: 'duplicate key value violates unique constraint "gpx_tracks_storage_path_key"',
  };
  const mockLookupEq = jest.fn();
  const mockLookupSingle = jest.fn();

  beforeEach(() => {
    mockTableFrom.mockImplementation((table: string) => {
      if (table === 'form_responses') return visitChain;
      if (table === 'sites_pa') return siteChain;
      return {
        insert: mockInsert,
        select: (_columns: string, options?: { head?: boolean }) =>
          options?.head ? { eq: mockSavedCountEq } : { eq: mockLookupEq },
      };
    });
    mockLookupEq.mockImplementation(() => ({ single: mockLookupSingle }));
    mockInsertSingle.mockResolvedValue({ data: null, error: DUPLICATE_PATH_ERROR });
  });

  it('(#426 F51) returns the row that the first save made and keeps the file', async () => {
    mockCaller('steward');
    mockLookupSingle.mockResolvedValue({
      data: { id: 17, track_point_count: 2, site_id: 7, form_response_id: VISIT_ID },
      error: null,
    });

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: true, trackId: 17, trackPointCount: 2 });
    expect(mockLookupEq).toHaveBeenCalledWith('storage_path', VALID_PATH);
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it.each([
    ['another site', { site_id: 8, form_response_id: VISIT_ID }],
    ['another visit', { site_id: 7, form_response_id: VISIT_ID + 1 }],
  ])('(#624) refuses a retry when the saved row is for %s and keeps its file', async (_label, savedFor) => {
    mockCaller('steward');
    mockLookupSingle.mockResolvedValue({ data: { id: 17, track_point_count: 2, ...savedFor }, error: null });

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The track could not be saved. Try again.' });
    expect(mockLookupEq).toHaveBeenCalledWith('storage_path', VALID_PATH);
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('(#426 F51) keeps the file of the saved row when that row cannot be read back', async () => {
    mockCaller('steward');
    mockLookupSingle.mockResolvedValue({ data: null, error: { message: 'timeout' } });

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The track could not be saved. Try again.' });
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('(#426 F51) still removes the file when a different unique constraint refuses the row', async () => {
    mockCaller('steward');
    mockInsertSingle.mockResolvedValue({
      data: null,
      error: { code: '23505', message: 'duplicate key value violates unique constraint "gpx_tracks_pkey"' },
    });

    const result = await saveGpxTrack(7, VALID_PATH, 'site-visit.gpx', VISIT_ID);

    expect(result).toEqual({ success: false, error: 'The track could not be saved. Try again.' });
    expect(mockLookupEq).not.toHaveBeenCalled();
    expect(mockRemove).toHaveBeenCalledWith([VALID_PATH]);
  });
});