/** @jest-environment node */
const mockGetUser = jest.fn();
const mockGetTracksForMap = jest.fn();
const mockGetSiteVisits = jest.fn();
const mockSaveGpxTrack = jest.fn();
const mockFindSite = jest.fn();
const mockSignedUpload = jest.fn();
const mockRemove = jest.fn();
const mockSelectList = jest.fn();
const mockDeleteSelect = jest.fn();

const sessionClient = {
  auth: { getUser: () => mockGetUser() },
  from: () => ({
    select: () => ({ eq: () => ({ order: () => mockSelectList() }) }),
    delete: () => ({ eq: () => ({ eq: () => ({ select: () => mockDeleteSelect() }) }) }),
  }),
  storage: { from: () => ({ remove: (...a: unknown[]) => mockRemove(...a) }) },
};

jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => sessionClient,
  createServerSupabase: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ order: () => mockSelectList() }) }),
    }),
    storage: { from: () => ({ createSignedUploadUrl: (p: string) => mockSignedUpload(p) }) },
  }),
}));
jest.mock('@/utils/supabase/tracks', () => ({
  getGpxTracksForMap: () => mockGetTracksForMap(),
  getSiteVisits: (...a: unknown[]) => mockGetSiteVisits(...a),
}));
jest.mock('@/utils/supabase/sites', () => ({
  setSiteBoundaryColor: jest.fn(),
  setSiteTypeBoundaryColor: jest.fn(),
}));
jest.mock('@/utils/gpx-track-actions', () => ({ saveGpxTrack: (...a: unknown[]) => mockSaveGpxTrack(...a) }));
const mockPersonLabels = jest.fn();
jest.mock('@/lib/personLabels', () => ({ getPersonLabels: (...a: unknown[]) => mockPersonLabels(...a) }));
jest.mock('@/lib/api/v1/server/sites', () => ({ findSite: (...a: unknown[]) => mockFindSite(...a) }));

import { HttpError, type Caller } from '@/lib/api/v1/server/auth';
import { createTrackUpload, deleteTrack, getTrackLines, listSiteTracks, listSiteVisits, saveTrack } from '@/lib/api/v1/server/tracks';
import { GET as getTrackVisitsRoute } from '@/app/api/v1/sites/[slug]/tracks/visits/route';

const steward: Caller = { userId: 'u1', email: 's@x.ca', isAdmin: false };
const admin: Caller = { userId: 'a1', email: 'a@x.ca', isAdmin: true };

const asRole = (role: string | null, approved = true) =>
  mockGetUser.mockResolvedValue({
    data: { user: role ? { app_metadata: { role, authenticated: approved } } : null },
    error: role ? null : { message: 'no session' },
  });

const status = async (p: Promise<unknown>) => {
  try {
    await p;
    return 200;
  } catch (e) {
    return e instanceof HttpError ? e.status : 500;
  }
};

beforeEach(() => {
  jest.clearAllMocks();
  asRole('steward');
  mockFindSite.mockResolvedValue({ id: 7, namesite: 'Pembina' });
  mockPersonLabels.mockResolvedValue(new Map());
});

describe('GPX track routes: who may use them (US 2.0.9)', () => {
  it.each([['viewer', true], [null, false], ['steward', false], ['admin', false]] as const)(
    '(#636) refuses role %s with approval %s before reading anything', async (role, approved) => {
      asRole(role, approved);
      for (const call of [
        () => getTrackLines(),
        () => listSiteTracks(steward, 'Pembina'),
        () => listSiteVisits(steward, 'Pembina'),
        () => createTrackUpload(steward, 'Pembina'),
        () => saveTrack(steward, 'Pembina', { path: 'p', fileName: 'a.gpx', formResponseId: 11 }),
        () => deleteTrack(steward, 'Pembina', '3'),
      ]) {
        expect(await status(call())).toBe(403);
      }
      expect(mockGetTracksForMap).not.toHaveBeenCalled();
      expect(mockSaveGpxTrack).not.toHaveBeenCalled();
      expect(mockSignedUpload).not.toHaveBeenCalled();
    },
  );

  it.each([
    { role: null, approved: false, status: 401, error: 'Sign in required.' },
    { role: 'admin', approved: false, status: 403, error: 'Your account is awaiting admin approval.' },
    { role: 'viewer', approved: true, status: 403, error: 'Only approved stewards and admins can use GPX tracks.' },
  ])('(#636) keeps the visit route response for role $role with approval $approved', async (fixture) => {
    asRole(fixture.role, fixture.approved);

    const response = await getTrackVisitsRoute(
      new Request('http://localhost/api/v1/sites/Pembina/tracks/visits'),
      { params: Promise.resolve({ slug: 'Pembina' }) },
    );

    expect(response.status).toBe(fixture.status);
    expect(await response.json()).toEqual({ error: fixture.error });
    expect(mockFindSite).not.toHaveBeenCalled();
    expect(mockGetSiteVisits).not.toHaveBeenCalled();
  });

  it('lets stewards and admins read the lines', async () => {
    mockGetTracksForMap.mockResolvedValue([
      { id: 1, originalFileName: 'a.gpx', points: [{ lat: 1, lon: 2, ele: null, time: null }, { lat: 3, lon: 4, ele: null, time: null }] },
      { id: 2, originalFileName: 'one.gpx', points: [{ lat: 1, lon: 2, ele: null, time: null }] },
    ]);
    for (const role of ['steward', 'admin']) {
      asRole(role);
      const lines = await getTrackLines();
      // A one-point track has no line.
      expect(lines.features).toHaveLength(1);
      expect(lines.features[0].geometry.coordinates).toEqual([[2, 1], [4, 3]]);
    }
  });
});

describe('listSiteTracks', () => {
  it('marks a track deletable for its uploader and for admins only', async () => {
    mockSelectList.mockResolvedValue({
      data: [
        { id: 1, original_file_name: 'mine.gpx', track_point_count: 5, created_at: 't', user_id: 'u1' },
        { id: 2, original_file_name: 'theirs.gpx', track_point_count: 9, created_at: 't', user_id: 'other' },
      ],
      error: null,
    });
    expect((await listSiteTracks(steward, 'Pembina')).map((t) => t.canDelete)).toEqual([true, false]);
    expect((await listSiteTracks(admin, 'Pembina')).map((t) => t.canDelete)).toEqual([true, true]);
  });
});

describe('listSiteTracks: the visit (F004 #334 AT3)', () => {
  it('returns the visit each track belongs to, and null for an older track', async () => {
    mockSelectList.mockResolvedValue({
      data: [
        {
          id: 1, original_file_name: 'a.gpx', track_point_count: 5, created_at: 't', user_id: 'u1',
          form_responses: { id: 11, inspection_no: 'SIR-11', inspection_date: '2026-11-01', created_at: '2026-11-01T12:00:00Z', archived_at: null },
        },
        { id: 2, original_file_name: 'b.gpx', track_point_count: 9, created_at: 't', user_id: 'u1', form_responses: null },
      ],
      error: null,
    });

    const tracks = await listSiteTracks(steward, 'Pembina');

    expect(tracks[0].visit).toEqual({
      id: 11,
      inspectionNo: 'SIR-11',
      inspectionDate: '2026-11-01',
      createdAt: '2026-11-01T12:00:00Z',
    });
    expect(tracks[1].visit).toBeNull();
  });

  it('(F004 #334 AT3 failure) hides an archived visit from a steward but keeps the track', async () => {
    mockSelectList.mockResolvedValue({
      data: [
        {
          id: 1, original_file_name: 'a.gpx', track_point_count: 5, created_at: 't', user_id: 'u1',
          form_responses: { id: 11, inspection_no: 'SIR-11', inspection_date: '2026-11-01', created_at: '2026-11-01T12:00:00Z', archived_at: '2026-11-02T12:00:00Z' },
        },
      ],
      error: null,
    });

    const tracks = await listSiteTracks(steward, 'Pembina');

    expect(tracks[0].id).toBe(1);
    expect(tracks[0].visit).toBeNull();
  });

  it('(F004 #334 AT3) shows an archived visit to an admin', async () => {
    mockSelectList.mockResolvedValue({
      data: [
        {
          id: 1, original_file_name: 'a.gpx', track_point_count: 5, created_at: 't', user_id: 'u1',
          form_responses: { id: 11, inspection_no: 'SIR-11', inspection_date: '2026-11-01', created_at: '2026-11-01T12:00:00Z', archived_at: '2026-11-02T12:00:00Z' },
        },
      ],
      error: null,
    });

    const tracks = await listSiteTracks(admin, 'Pembina');

    expect(tracks[0].visit?.id).toBe(11);
  });
});

describe('listSiteVisits (F004 #334 AT2)', () => {
  it('reads the current visits of the site through the shared query', async () => {
    mockGetSiteVisits.mockResolvedValue([
      { id: 11, inspectionNo: 'SIR-11', inspectionDate: '2026-11-01', createdAt: '2026-11-01T12:00:00Z' },
    ]);

    const visits = await listSiteVisits(steward, 'Pembina');

    expect(mockFindSite).toHaveBeenCalledWith('Pembina', false);
    expect(mockGetSiteVisits).toHaveBeenCalledWith(7);
    expect(visits).toHaveLength(1);
  });
});

describe('listSiteTracks: who uploaded (1.0.7 MA-connect)', () => {
  const rows = [
    { id: 1, original_file_name: 'a.gpx', track_point_count: 5, created_at: 't', user_id: 'u1' },
    { id: 2, original_file_name: 'b.gpx', track_point_count: 9, created_at: 't', user_id: 'u2' },
  ];

  it('names the uploader as the person with the member number', async () => {
    mockSelectList.mockResolvedValue({ data: rows, error: null });
    mockPersonLabels.mockResolvedValue(new Map([['u1', { label: 'Frank Potter · SAPAA-000123' }]]));
    const tracks = await listSiteTracks(steward, 'Pembina');
    expect(mockPersonLabels).toHaveBeenCalledWith(['u1', 'u2']);
    // u2 has no person: nothing is shown, not an id or an email.
    expect(tracks.map((t) => t.uploadedBy)).toEqual(['Frank Potter · SAPAA-000123', null]);
  });

  it('shows no uploader when the people could not be read, and still lists the tracks', async () => {
    mockSelectList.mockResolvedValue({ data: rows, error: null });
    const tracks = await listSiteTracks(steward, 'Pembina');
    expect(tracks).toHaveLength(2);
    expect(tracks.every((t) => t.uploadedBy === null)).toBe(true);
  });
});

describe('createTrackUpload', () => {
  it('signs a key in the caller\'s own folder, never one the caller names', async () => {
    mockSignedUpload.mockImplementation(async (path: string) => ({ data: { path, signedUrl: `https://s/${path}`, token: 't' }, error: null }));
    const { path } = await createTrackUpload(steward, 'Pembina');
    expect(path).toMatch(/^u1\/[0-9a-f-]{36}\/track\.gpx$/);
  });

  it('fails without a URL when the bucket refuses', async () => {
    mockSignedUpload.mockResolvedValue({ data: null, error: { message: 'x' } });
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(await status(createTrackUpload(steward, 'Pembina'))).toBe(500);
  });
});

describe('saveTrack', () => {
  it('rejects a body that is not { path, fileName, formResponseId }', async () => {
    for (const body of [null, [], {}, { path: 'p' }, { path: 1, fileName: 'a.gpx' }, { path: 'p', fileName: {} }]) {
      expect(await status(saveTrack(steward, 'Pembina', body))).toBe(400);
    }
    expect(mockSaveGpxTrack).not.toHaveBeenCalled();
  });

  it('(F004 #334 AT2, S5-GPX-06) rejects a missing or invalid visit id with the upload form message', async () => {
    const invalid = [undefined, null, 0, -1, 1.5, '11'];
    for (const formResponseId of invalid) {
      await expect(saveTrack(steward, 'Pembina', { path: 'p', fileName: 'a.gpx', formResponseId }))
        .rejects.toMatchObject({ status: 400, message: 'Choose the visit this track belongs to.' });
    }
    // #624: saveGpxTrack runs with visit 0 only to refuse the track and remove the staged file.
    expect(mockFindSite).toHaveBeenCalledTimes(invalid.length);
    expect(mockSaveGpxTrack).toHaveBeenCalledTimes(invalid.length);
    for (const call of mockSaveGpxTrack.mock.calls) expect(call).toEqual([7, 'p', 'a.gpx', 0]);
  });

  it('hands the checks to saveGpxTrack and maps its answer', async () => {
    mockSaveGpxTrack.mockResolvedValueOnce({ success: true, trackId: 11, trackPointCount: 42 });
    expect(await saveTrack(steward, 'Pembina', {
      path: 'u1/x/track.gpx', fileName: 'a.gpx', formResponseId: 9,
    })).toEqual({ id: 11, pointCount: 42 });
    expect(mockSaveGpxTrack).toHaveBeenCalledWith(7, 'u1/x/track.gpx', 'a.gpx', 9);

    mockSaveGpxTrack.mockResolvedValueOnce({ success: false, error: 'The file is larger than 50 MB.' });
    await expect(saveTrack(steward, 'Pembina', {
      path: 'p', fileName: 'a.gpx', formResponseId: 9,
    })).rejects.toMatchObject({
      status: 400,
      message: 'The file is larger than 50 MB.',
    });
  });
});

describe('deleteTrack', () => {
  it('rejects a track id that is not a plain number', async () => {
    for (const id of ['abc', '1;drop', '-1', '']) expect(await status(deleteTrack(steward, 'Pembina', id))).toBe(400);
  });

  it('deletes the row, then its file', async () => {
    mockDeleteSelect.mockResolvedValue({ data: [{ storage_path: 'u1/x/track.gpx' }], error: null });
    mockRemove.mockResolvedValue({ error: null });
    expect(await deleteTrack(steward, 'Pembina', '3')).toEqual({ ok: true });
    expect(mockRemove).toHaveBeenCalledWith(['u1/x/track.gpx']);
  });

  it('answers 404 and leaves the file when the policy hides the row', async () => {
    mockDeleteSelect.mockResolvedValue({ data: [], error: null });
    expect(await status(deleteTrack(steward, 'Pembina', '3'))).toBe(404);
    expect(mockRemove).not.toHaveBeenCalled();
  });
});
