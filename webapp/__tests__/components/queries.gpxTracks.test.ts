import { getGpxTrackPoints, getGpxTracksBySite, getGpxTracksForMap, getSiteVisits } from '../../utils/supabase/tracks';
import { createServerSupabase, createClient } from '../../utils/supabase/server';

jest.mock('../../utils/supabase/server', () => ({
  createServerSupabase: jest.fn(),
  createClient: jest.fn(),
}));

const mockDownload = jest.fn();
const mockServiceFrom = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();
const mockIs = jest.fn();
const mockOrder = jest.fn();
const mockSingle = jest.fn();
const mockMaybeSingle = jest.fn();
const mockOr = jest.fn();
const mockRange = jest.fn();
const queryChain = {
  eq: mockEq,
  is: mockIs,
  order: mockOrder,
  single: mockSingle,
  maybeSingle: mockMaybeSingle,
  or: mockOr,
  range: mockRange,
};

function mockCaller(role: string, approved = true) {
  (createClient as jest.Mock).mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: {
          user: {
            id: 'user-uuid',
            app_metadata: { role, authenticated: approved },
          },
        },
        error: null,
      }),
    },
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockCaller('steward');
  (createServerSupabase as jest.Mock).mockReturnValue({
    from: mockServiceFrom,
    storage: { from: () => ({ download: mockDownload }) },
  });
  mockServiceFrom.mockImplementation(() => ({ select: mockSelect }));
  mockSelect.mockImplementation(() => queryChain);
  mockEq.mockImplementation(() => queryChain);
  mockIs.mockImplementation(() => queryChain);
  mockOr.mockImplementation(() => queryChain);
  // The site visibility check finds site 7 unless a test says it cannot.
  mockMaybeSingle.mockResolvedValue({ data: { id: 7 }, error: null });
});

// jsdom has no TextEncoder, and the test files are ASCII.
function encode(text: string): Uint8Array {
  return Uint8Array.from(text, (character) => character.charCodeAt(0));
}

const VALID_GPX = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="test" xmlns="http://www.topografix.com/GPX/1/1">
  <trk><trkseg>
    <trkpt lat="53.5461" lon="-113.4938"><ele>650.5</ele></trkpt>
    <trkpt lat="53.5560" lon="-113.5010"/>
  </trkseg></trk>
</gpx>`;

describe('getGpxTracksBySite (US 2.0.9)', () => {
  it('lists the saved tracks of a site for an approved user', async () => {
    mockOrder.mockResolvedValue({
      data: [
        {
          id: 9,
          original_file_name: 'visit.gpx',
          track_point_count: 2,
          created_at: '2026-10-20T12:00:00Z',
        },
      ],
      error: null,
    });

    const tracks = await getGpxTracksBySite(7);

    expect(mockServiceFrom).toHaveBeenCalledWith('gpx_tracks');
    expect(tracks).toEqual([
      {
        id: 9,
        originalFileName: 'visit.gpx',
        trackPointCount: 2,
        createdAt: '2026-10-20T12:00:00Z',
        visit: null,
      },
    ]);
  });

  it('(F004 #334 AT3) reads back the visit each track belongs to', async () => {
    mockOrder.mockResolvedValue({
      data: [
        {
          id: 9,
          original_file_name: 'visit.gpx',
          track_point_count: 2,
          created_at: '2026-10-20T12:00:00Z',
          form_responses: {
            id: 11,
            inspection_no: 'SIR-11',
            inspection_date: '2026-10-19',
            created_at: '2026-10-19T12:00:00Z',
            archived_at: null,
          },
        },
      ],
      error: null,
    });

    const [track] = await getGpxTracksBySite(7);

    expect(track.visit).toEqual({
      id: 11,
      inspectionNo: 'SIR-11',
      inspectionDate: '2026-10-19',
      createdAt: '2026-10-19T12:00:00Z',
    });
  });

  it('(F004 #334 AT3 failure) hides an archived visit from a steward but keeps the track', async () => {
    mockOrder.mockResolvedValue({
      data: [
        {
          id: 9,
          original_file_name: 'visit.gpx',
          track_point_count: 2,
          created_at: '2026-10-20T12:00:00Z',
          form_responses: {
            id: 11,
            inspection_no: 'SIR-11',
            inspection_date: '2026-10-19',
            created_at: '2026-10-19T12:00:00Z',
            archived_at: '2026-10-25T12:00:00Z',
          },
        },
      ],
      error: null,
    });

    const [track] = await getGpxTracksBySite(7);

    expect(track.id).toBe(9);
    expect(track.visit).toBeNull();
  });

  it('(F004 #334 AT3) shows an archived visit to an admin', async () => {
    mockCaller('admin');
    mockOrder.mockResolvedValue({
      data: [
        {
          id: 9,
          original_file_name: 'visit.gpx',
          track_point_count: 2,
          created_at: '2026-10-20T12:00:00Z',
          form_responses: {
            id: 11,
            inspection_no: 'SIR-11',
            inspection_date: '2026-10-19',
            created_at: '2026-10-19T12:00:00Z',
            archived_at: '2026-10-25T12:00:00Z',
          },
        },
      ],
      error: null,
    });

    const [track] = await getGpxTracksBySite(7);

    expect(track.visit).toEqual({
      id: 11,
      inspectionNo: 'SIR-11',
      inspectionDate: '2026-10-19',
      createdAt: '2026-10-19T12:00:00Z',
    });
  });

  it('refuses a caller who is not approved', async () => {
    mockCaller('steward', false);

    await expect(getGpxTracksBySite(7)).rejects.toThrow(
      'Only approved stewards and admins can view GPX tracks.'
    );
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('refuses an approved caller whose role is neither steward nor admin', async () => {
    mockCaller('viewer', true);

    await expect(getGpxTracksBySite(7)).rejects.toThrow(
      'Only approved stewards and admins can view GPX tracks.'
    );
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('throws the database message when the read fails', async () => {
    mockOrder.mockResolvedValue({ data: null, error: { message: 'relation missing' } });

    await expect(getGpxTracksBySite(7)).rejects.toThrow('relation missing');
  });
});

describe('getSiteVisits (F004 #334 AT2)', () => {
  // #631: the visits are read through fetchAll, one .range() page at a time.
  beforeEach(() => {
    mockOrder.mockImplementation(() => queryChain);
  });
  afterEach(() => {
    mockOrder.mockReset();
    mockRange.mockReset();
  });

  it('lists the current active visits of the site', async () => {
    mockRange.mockResolvedValue({
      data: [
        {
          id: 11,
          inspection_no: 'SIR-11',
          inspection_date: '2026-10-19',
          created_at: '2026-10-19T12:00:00Z',
        },
      ],
      error: null,
    });

    const visits = await getSiteVisits(7);

    expect(mockServiceFrom).toHaveBeenCalledWith('form_responses');
    expect(mockEq.mock.calls).toEqual([['id', 7], ['site_id', 7], ['is_active', true]]);
    expect(mockIs.mock.calls).toEqual([['archived_at', null], ['archived_at', null]]);
    expect(mockOrder).toHaveBeenCalledWith('inspection_date', { ascending: false, nullsFirst: false });
    expect(mockOrder).toHaveBeenCalledWith('id', { ascending: false });
    expect(mockRange).toHaveBeenCalledTimes(1);
    expect(mockRange).toHaveBeenCalledWith(0, 999);
    expect(visits).toEqual([
      {
        id: 11,
        inspectionNo: 'SIR-11',
        inspectionDate: '2026-10-19',
        createdAt: '2026-10-19T12:00:00Z',
      },
    ]);
  });

  it('refuses a caller who is not approved', async () => {
    mockCaller('steward', false);

    await expect(getSiteVisits(7)).rejects.toThrow(
      'Only approved stewards and admins can view GPX tracks.'
    );
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('(F004 #334 AT2 failure) refuses a site that is not visible to a steward', async () => {
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });

    await expect(getSiteVisits(7)).rejects.toThrow('Site not found');
    expect(mockServiceFrom).not.toHaveBeenCalledWith('form_responses');
  });

  it('(F004 #334 AT2 failure) refuses an archived site for an admin too', async () => {
    mockCaller('admin');
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });

    await expect(getSiteVisits(7)).rejects.toThrow('Site not found');
  });

  it('limits a steward to active sites, and lets an admin read an inactive site', async () => {
    mockRange.mockResolvedValue({ data: [], error: null });

    await getSiteVisits(7);
    expect(mockOr).toHaveBeenCalledWith('is_active.eq.true,is_active.is.null');

    jest.clearAllMocks();
    mockCaller('admin');
    mockMaybeSingle.mockResolvedValue({ data: { id: 7 }, error: null });
    mockRange.mockResolvedValue({ data: [], error: null });

    await getSiteVisits(7);
    expect(mockOr).not.toHaveBeenCalled();
  });

  it('throws the database message when the read fails', async () => {
    mockRange.mockResolvedValue({ data: null, error: { message: 'relation missing' } });

    await expect(getSiteVisits(7)).rejects.toThrow('relation missing');
  });

  it('(#631) reads across multiple 1,000-row pages until a short page stops fetchAll', async () => {
    const firstPage = Array.from({ length: 1000 }, (_, index) => ({
      id: 2000 - index,
      inspection_no: `2026-${index + 1}`,
      inspection_date: '2026-10-08',
      created_at: '2026-10-08T18:00:00.000Z',
    }));
    const secondPage = [{
      id: 1,
      inspection_no: '2025-001',
      inspection_date: '2025-05-01',
      created_at: '2025-05-01T12:00:00.000Z',
    }];
    mockRange
      .mockResolvedValueOnce({ data: firstPage, error: null })
      .mockResolvedValueOnce({ data: secondPage, error: null });

    const visits = await getSiteVisits(7);

    expect(visits).toHaveLength(1001);
    expect(mockRange.mock.calls).toEqual([[0, 999], [1000, 1999]]);
  });
});

describe('getGpxTrackPoints (US 2.0.9 AT4)', () => {
  it('reads a stored track back with the same track points as the uploaded file', async () => {
    mockSingle.mockResolvedValue({
      data: { id: 9, storage_path: 'user-uuid/upload-1/visit.gpx' },
      error: null,
    });
    mockDownload.mockResolvedValue({
      data: { arrayBuffer: async () => encode(VALID_GPX).buffer },
      error: null,
    });

    const points = await getGpxTrackPoints(9);

    expect(mockDownload).toHaveBeenCalledWith('user-uuid/upload-1/visit.gpx');
    expect(points).toEqual([
      { lat: 53.5461, lon: -113.4938, ele: 650.5, time: null },
      { lat: 53.556, lon: -113.501, ele: null, time: null },
    ]);
  });

  it('refuses a caller who is not approved', async () => {
    mockCaller('steward', false);

    await expect(getGpxTrackPoints(9)).rejects.toThrow(
      'Only approved stewards and admins can view GPX tracks.'
    );
    expect(mockDownload).not.toHaveBeenCalled();
  });

  it('refuses an approved caller whose role is neither steward nor admin', async () => {
    mockCaller('viewer', true);

    await expect(getGpxTrackPoints(9)).rejects.toThrow(
      'Only approved stewards and admins can view GPX tracks.'
    );
    expect(mockDownload).not.toHaveBeenCalled();
  });

  it('throws when the track row is not found', async () => {
    mockSingle.mockResolvedValue({ data: null, error: { message: 'no rows' } });

    await expect(getGpxTrackPoints(9)).rejects.toThrow('The GPX track could not be found.');
  });

  it('throws when the stored object cannot be read', async () => {
    mockSingle.mockResolvedValue({
      data: { id: 9, storage_path: 'user-uuid/upload-1/visit.gpx' },
      error: null,
    });
    mockDownload.mockResolvedValue({ data: null, error: { message: 'not found' } });

    await expect(getGpxTrackPoints(9)).rejects.toThrow('The stored GPX file could not be read.');
  });

  it('throws when the stored file is no longer a valid GPX track', async () => {
    mockSingle.mockResolvedValue({
      data: { id: 9, storage_path: 'user-uuid/upload-1/visit.gpx' },
      error: null,
    });
    mockDownload.mockResolvedValue({
      data: { arrayBuffer: async () => encode('this is not xml at all').buffer },
      error: null,
    });

    await expect(getGpxTrackPoints(9)).rejects.toThrow(
      'The stored GPX file is not a valid track.'
    );
  });
});

describe('getGpxTracksForMap', () => {
  const TRACK_ROWS = [
    { id: 9, original_file_name: 'visit.gpx', storage_path: 'user-uuid/upload-1/visit.gpx', map_line: null },
    { id: 10, original_file_name: 'broken.gpx', storage_path: 'user-uuid/upload-2/broken.gpx', map_line: null },
  ];
  const STORED_LINE = [[-113.4938, 53.5461], [-113.501, 53.556]];
  const STORED_POINTS = [
    { lat: 53.5461, lon: -113.4938, ele: null, time: null },
    { lat: 53.556, lon: -113.501, ele: null, time: null },
  ];
  const mockUpdate = jest.fn();
  const mockUpdateEq = jest.fn();
  const mockUpdateIs = jest.fn();

  beforeEach(() => {
    mockServiceFrom.mockImplementation(() => ({ select: mockSelect, update: mockUpdate }));
    mockUpdate.mockImplementation(() => ({ eq: mockUpdateEq }));
    mockUpdateEq.mockImplementation(() => ({ is: mockUpdateIs }));
    mockUpdateIs.mockResolvedValue({ error: null });
  });

  it('(#636) draws a track from its stored line and downloads no file', async () => {
    mockOrder.mockResolvedValue({ data: [{ ...TRACK_ROWS[0], map_line: STORED_LINE }], error: null });

    const tracks = await getGpxTracksForMap();

    expect(mockSelect).toHaveBeenCalledWith('id, original_file_name, storage_path, map_line');
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(tracks).toEqual([{ id: 9, originalFileName: 'visit.gpx', points: STORED_POINTS }]);
  });

  it('(#636) reads an older track without a stored line from its file once and stores the line', async () => {
    mockOrder.mockResolvedValue({ data: [TRACK_ROWS[0]], error: null });
    mockDownload.mockResolvedValue({
      data: { arrayBuffer: async () => encode(VALID_GPX).buffer },
      error: null,
    });

    const tracks = await getGpxTracksForMap();

    expect(mockServiceFrom).toHaveBeenCalledWith('gpx_tracks');
    expect(mockDownload).toHaveBeenCalledWith('user-uuid/upload-1/visit.gpx');
    expect(mockUpdate).toHaveBeenCalledWith({ map_line: STORED_LINE });
    expect(mockUpdateEq).toHaveBeenCalledWith('id', 9);
    // A concurrent load that stored the line first is not overwritten.
    expect(mockUpdateIs).toHaveBeenCalledWith('map_line', null);
    expect(tracks).toEqual([{ id: 9, originalFileName: 'visit.gpx', points: STORED_POINTS }]);
  });

  it('(#636) still draws an older track when its line cannot be stored', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockOrder.mockResolvedValue({ data: [TRACK_ROWS[0]], error: null });
    mockDownload.mockResolvedValue({
      data: { arrayBuffer: async () => encode(VALID_GPX).buffer },
      error: null,
    });
    mockUpdateIs.mockResolvedValue({ error: { message: 'update failed' } });

    const tracks = await getGpxTracksForMap();

    expect(tracks).toEqual([{ id: 9, originalFileName: 'visit.gpx', points: STORED_POINTS }]);
    expect(console.error).toHaveBeenCalledWith('Failed to store the map line of a GPX track', { message: 'update failed' });
  });

  it('skips an unreadable file so the other tracks still load', async () => {
    mockOrder.mockResolvedValue({ data: TRACK_ROWS, error: null });
    mockDownload.mockImplementation((path: string) =>
      Promise.resolve(
        path.endsWith('broken.gpx')
          ? { data: null, error: { message: 'not found' } }
          : { data: { arrayBuffer: async () => encode(VALID_GPX).buffer }, error: null }
      )
    );

    const tracks = await getGpxTracksForMap();

    expect(tracks).toHaveLength(1);
    expect(tracks[0].id).toBe(9);
    expect(mockUpdateEq).toHaveBeenCalledTimes(1);
  });

  it('keeps 2000 evenly spaced points, first and last included, of a very long track (US 2.0.1)', async () => {
    const trackPoints = Array.from(
      { length: 5001 },
      (_, index) => `<trkpt lat="${53 + index / 100000}" lon="-113.5"/>`
    ).join('');
    const longGpx = `<gpx version="1.1"><trk><trkseg>${trackPoints}</trkseg></trk></gpx>`;
    mockOrder.mockResolvedValue({ data: [TRACK_ROWS[0]], error: null });
    mockDownload.mockResolvedValue({
      data: { arrayBuffer: async () => encode(longGpx).buffer },
      error: null,
    });

    const [track] = await getGpxTracksForMap();

    expect(track.points).toHaveLength(2000);
    expect(track.points[0].lat).toBe(53);
    expect(track.points[1999].lat).toBeCloseTo(53.05, 5);
    expect(mockUpdate.mock.calls[0][0].map_line).toHaveLength(2000);
  });

  it('refuses a caller who is not approved', async () => {
    mockCaller('steward', false);

    await expect(getGpxTracksForMap()).rejects.toThrow(
      'Only approved stewards and admins can view GPX tracks.'
    );
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('throws the database message when the read fails', async () => {
    mockOrder.mockResolvedValue({ data: null, error: { message: 'relation missing' } });

    await expect(getGpxTracksForMap()).rejects.toThrow('relation missing');
  });

  it('(#426 F40) downloads no more than 4 GPX files at the same time and keeps the track order', async () => {
    const rows = Array.from({ length: 10 }, (_, index) => ({
      id: index + 1,
      original_file_name: `visit-${index + 1}.gpx`,
      storage_path: `user-uuid/upload-${index + 1}/visit.gpx`,
      map_line: null,
    }));
    mockOrder.mockResolvedValue({ data: rows, error: null });
    let running = 0;
    let mostRunning = 0;
    mockDownload.mockImplementation(async (path: string) => {
      running += 1;
      mostRunning = Math.max(mostRunning, running);
      // The early rows finish last, so a result in the wrong slot would change the order.
      const rowNumber = Number(/upload-(\d+)/.exec(path)?.[1]);
      await new Promise((resolve) => setTimeout(resolve, (11 - rowNumber) * 2));
      running -= 1;
      return { data: { arrayBuffer: async () => encode(VALID_GPX).buffer }, error: null };
    });

    const tracks = await getGpxTracksForMap();

    expect(mockDownload).toHaveBeenCalledTimes(10);
    expect(mostRunning).toBe(4);
    expect(tracks.map((track) => track.id)).toEqual(rows.map((row) => row.id));
  });
});
