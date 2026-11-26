import * as queries from '../../utils/supabase/queries';
import * as sites from '../../utils/supabase/sites';
import * as reports from '../../utils/supabase/reports';
import * as media from '../../utils/supabase/media';
import * as forms from '../../utils/supabase/forms';
import * as tracks from '../../utils/supabase/tracks';
import * as users from '../../utils/supabase/users';
import * as statistics from '../../utils/supabase/statistics';
import { createClient, createServerSupabase } from '../../utils/supabase/server';

jest.mock('../../utils/supabase/server', () => ({
  createClient: jest.fn(),
  createServerSupabase: jest.fn(),
}));

const domains = { sites, reports, media, forms, tracks, users, statistics };
const callerId = '11111111-1111-4111-8111-111111111111';
const mockGetUser = jest.fn();
const mockFrom = jest.fn();
const mockRpc = jest.fn();

function setResult(data: unknown, error: { message: string } | null = null) {
  const result = { data, error };
  const query = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    is: jest.fn().mockReturnThis(),
    or: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    single: jest.fn().mockReturnThis(),
    then: (resolve: (value: typeof result) => unknown) => Promise.resolve(result).then(resolve),
  };
  mockFrom.mockReturnValue(query);
  mockRpc.mockResolvedValue(result);
  return query;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUser.mockResolvedValue({
    data: { user: { id: callerId, app_metadata: { role: 'admin', authenticated: true } } },
    error: null,
  });
  jest.mocked(createClient).mockResolvedValue({ auth: { getUser: mockGetUser } } as never);
  jest.mocked(createServerSupabase).mockReturnValue({ from: mockFrom, rpc: mockRpc } as never);
});

describe('query module split (#379)', () => {
  it.each(Object.entries(domains))('(#379 AT1 success) keeps the %s actions at the old import path', (_domain, actions) => {
    for (const [name, action] of Object.entries(actions)) {
      expect(queries[name as keyof typeof queries]).toBe(action);
    }
  });

  it('(#379 AT1 failure) keeps private helpers and constants out of the public exports', () => {
    const actions = Object.values(domains).flatMap((domain) => Object.keys(domain));
    expect(actions).toHaveLength(64);
    expect(new Set(actions).size).toBe(actions.length);
    expect(Object.keys(queries).sort()).toEqual(actions.sort());
    for (const exportedActions of [queries, ...Object.values(domains)]) {
      for (const name of ['getNextFormInspectionNumber', 'validateResponseId', 'requireApprovedTrackReader', 'READ_DENIED', 'REPORT_WRITE_DENIED']) {
        expect(exportedActions).not.toHaveProperty(name);
      }
    }
  });

  const readCases = [
    { domain: 'sites', run: () => sites.getCurrentSiteId('Alpha'), data: { id: 7 }, expected: 7, returnsNullOnError: false },
    { domain: 'reports', run: () => reports.getResponseOwnerId(7), data: { user_id: callerId }, expected: callerId, returnsNullOnError: true },
    { domain: 'forms', run: () => forms.getDateOfVisitQuestionId(), data: { id: 21 }, expected: 21, returnsNullOnError: true },
    {
      domain: 'tracks', run: () => tracks.getGpxTracksBySite(7),
      data: [{ id: 2, original_file_name: 'visit.gpx', track_point_count: 3, created_at: '2026-11-01' }],
      expected: [{ id: 2, originalFileName: 'visit.gpx', trackPointCount: 3, createdAt: '2026-11-01', visit: null }],
      returnsNullOnError: false,
    },
    {
      domain: 'statistics', run: () => statistics.getNaturalnessDistribution(),
      data: [{ naturalness_score: 'Good', count: '2' }],
      expected: [{ naturalness_score: 'Good', count: 2 }], returnsNullOnError: false,
    },
  ];

  it.each(readCases)('(#379 AT2 success) keeps the $domain result', async ({ run, data, expected }) => {
    setResult(data);
    await expect(run()).resolves.toEqual(expected);
  });

  it.each(readCases)('(#379 AT2 failure) keeps the $domain database error result', async ({ run, returnsNullOnError }) => {
    setResult(null, { message: 'read failed' });
    if (returnsNullOnError) await expect(run()).resolves.toBeNull();
    else await expect(run()).rejects.toThrow('read failed');
  });

  it.each(readCases)('(#379 AT2 failure) refuses an unapproved caller in $domain before a service read', async ({ run }) => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: callerId, app_metadata: { role: 'admin', authenticated: false } } },
      error: null,
    });
    await expect(run()).rejects.toThrow();
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('(#379 AT2 success) keeps the user ID result', async () => {
    await expect(users.getCurrentUserUid()).resolves.toBe(callerId);
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('(#379 AT2 failure) keeps the user session error', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'session failed' } });
    await expect(users.getCurrentUserUid()).rejects.toThrow('session failed');
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  const attachment = { response_id: 7, question_id: 31, site_id: 3, storage_key: 'inspections/3/7/31/photo.jpg' };

  it('(#379 AT2 success) checks report ownership before media insertion', async () => {
    const query = setResult([{ id: 9 }]);
    const ownerQuery = { ...query, maybeSingle: jest.fn().mockResolvedValue({ data: { user_id: callerId, site_id: 3 }, error: null }) };
    mockFrom.mockReturnValueOnce(ownerQuery);
    await expect(media.insertInspectionAttachments([attachment])).resolves.toEqual([{ id: 9 }]);
    expect(mockFrom.mock.calls.map(([table]) => table)).toEqual(['form_responses', 'attachments']);
    expect(query.insert).toHaveBeenCalledWith([attachment]);
  });

  it('(#379 AT2 failure) refuses media insertion for a different report owner', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: callerId, app_metadata: { role: 'steward', authenticated: true } } },
      error: null,
    });
    const query = setResult(null);
    mockFrom.mockReturnValue({ ...query, maybeSingle: jest.fn().mockResolvedValue({ data: { user_id: 'other-user', site_id: 3 }, error: null }) });
    await expect(media.insertInspectionAttachments([attachment])).rejects.toThrow('You are not allowed to change this report.');
    expect(query.insert).not.toHaveBeenCalled();
  });
});
