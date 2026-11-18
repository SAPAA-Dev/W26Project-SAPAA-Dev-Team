jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body, init) => ({
      status: init?.status ?? 200,
      json: async () => body,
    })),
  },
}));

import { GET, PATCH } from '@/app/api/profile/route';
import { createClient, createServerSupabase } from '@/utils/supabase/server';

jest.mock('@/utils/supabase/server', () => ({
  createClient: jest.fn(),
  createServerSupabase: jest.fn(),
}));

type QueryResult = Record<string, unknown>;

function makeQuery(result: QueryResult) {
  const query: Record<string, unknown> = {};
  ['select', 'eq', 'not', 'is', 'in', 'order', 'range', 'limit', 'overrideTypes', 'update'].forEach((method) => {
    query[method] = jest.fn(() => query);
  });
  query.maybeSingle = jest.fn(async () => result);
  return query;
}

function makeRequest(params: Record<string, string>, body?: unknown) {
  return {
    nextUrl: { searchParams: new URLSearchParams(params) },
    json: async () => {
      if (body === undefined) throw new Error('no body');
      return body;
    },
  };
}

const VIEWER = { id: '11111111-1111-1111-1111-111111111111', app_metadata: { authenticated: true } };
const PERSON = {
  id: 42,
  auth_user_id: VIEWER.id,
  display_name: 'Jamie Rivera',
  skills: ['Bird ID'],
  focus_areas: ['Wetlands'],
  person_logins: [{ auth_user_id: VIEWER.id }],
};

describe('/api/profile', () => {
  const mockGetUser = jest.fn();
  const mockAdminFrom = jest.fn();
  const mockRpc = jest.fn();
  const mockGetUserById = jest.fn();
  const mockSessionRpc = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: mockGetUser }, rpc: mockSessionRpc, from: jest.fn() });
    (createServerSupabase as jest.Mock).mockReturnValue({
      from: mockAdminFrom,
      rpc: mockRpc,
      auth: { admin: { getUserById: mockGetUserById } },
    });
    mockGetUser.mockResolvedValue({ data: { user: VIEWER }, error: null });
    mockAdminFrom.mockReturnValue(makeQuery({ data: PERSON, error: null }));
    mockRpc.mockResolvedValue({ data: 2, error: null });
    mockSessionRpc.mockResolvedValue({ data: PERSON.id, error: null });
    mockGetUserById.mockResolvedValue({
      data: { user: { app_metadata: { role: 'admin' }, created_at: '2024-06-15T12:00:00.000Z' } },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('GET', () => {
    it('answers 404 for a personId that is not a whole number', async () => {
      const response = await GET(makeRequest({ personId: 'abc' }) as never);

      expect(response.status).toBe(404);
      expect(mockAdminFrom).not.toHaveBeenCalled();
    });

    it('answers 404 for a personId that is not a whole number on any page', async () => {
      const response = await GET(makeRequest({ personId: '-1' }) as never);

      expect(response.status).toBe(404);
      expect(mockAdminFrom).not.toHaveBeenCalled();
    });

    it.each(['9223372036854775808', '99999999999999999999999'])(
      'answers 404 for a personId %s that is larger than a bigint',
      async (personId) => {
        const response = await GET(makeRequest({ personId }) as never);

        expect(response.status).toBe(404);
        expect(mockAdminFrom).not.toHaveBeenCalled();
      },
    );

    it('looks up the largest bigint personId', async () => {
      await GET(makeRequest({ personId: '9223372036854775807' }) as never);

      expect(mockAdminFrom).toHaveBeenCalledWith('people');
    });

    it('answers 503 only when the people table is missing', async () => {
      mockAdminFrom.mockReturnValue(
        makeQuery({ data: null, error: { code: '42P01', message: 'relation "public.people" does not exist' } }),
      );

      const response = await GET(makeRequest({}) as never);

      expect(response.status).toBe(503);
    });

    it('does not treat an error that mentions people as a missing table', async () => {
      mockAdminFrom.mockReturnValue(
        makeQuery({ data: null, error: { code: '23514', message: 'check constraint on people failed' } }),
      );

      const response = await GET(makeRequest({}) as never);
      const body = await response.json();

      expect(response.status).toBe(500);
      expect(body).toEqual({ error: 'Unable to load this profile.' });
    });

    it('returns an empty history when the person has no linked login', async () => {
      mockAdminFrom.mockReturnValue(
        makeQuery({ data: { ...PERSON, auth_user_id: null, person_logins: [] }, error: null }),
      );

      const response = await GET(makeRequest({ personId: '42' }) as never);
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body.stats).toEqual({
        inspectionCount: 0,
        distinctSiteCount: 0,
        topSite: null,
        mostRecentSite: null,
        reportsThisYear: 0,
        accountCreatedAt: null,
        countyCount: 0,
        topCounty: null,

      });
      expect(body).not.toHaveProperty('activityPoints');
      expect(body.history).toEqual([]);
      expect(body.isOwner).toBe(false);
      expect(mockAdminFrom).not.toHaveBeenCalledWith('form_responses');
      expect(mockAdminFrom).not.toHaveBeenCalledWith('homepage_image_uploads');
      expect(mockRpc).not.toHaveBeenCalled();
    });

    describe('every login of a person (1.0.7 AT8)', () => {
      const OTHER_LOGIN = '22222222-2222-2222-2222-222222222222';
      const twoLogins = { ...PERSON, auth_user_id: OTHER_LOGIN, person_logins: [{ auth_user_id: OTHER_LOGIN }, { auth_user_id: VIEWER.id }] };

      function tables(profileRow: unknown, reports: unknown[]) {
        const profileQuery = makeQuery({ data: profileRow, error: null });
        const reportsQuery: Record<string, unknown> = { data: reports, error: null, count: reports.length };
        ['select', 'eq', 'in', 'or', 'not', 'is', 'order', 'range', 'overrideTypes'].forEach((method) => {
          reportsQuery[method] = jest.fn(() => reportsQuery);
        });
        const photosQuery = makeQuery({ data: [], error: null });
        mockAdminFrom.mockImplementation((table: string) => {
          if (table === 'form_responses') return reportsQuery;
          if (table === 'homepage_image_uploads') return photosQuery;
          return profileQuery;
        });
        return { profileQuery, reportsQuery, photosQuery };
      }

      it('finds the signed-in profile through the login link, not the first login', async () => {
        const { profileQuery, photosQuery } = tables(twoLogins, []);

        const response = await GET(makeRequest({}) as never);
        const body = await response.json();

        expect(response.status).toBe(200);
        expect(photosQuery.in).toHaveBeenCalledWith('user_id', [OTHER_LOGIN, VIEWER.id]);
        expect(body.activityPoints).toEqual(expect.objectContaining({ total: 0 }));
        expect(profileQuery.select).toHaveBeenCalledWith(expect.stringContaining('viewer_login:person_logins!inner()'));
        expect(profileQuery.eq).toHaveBeenCalledWith('viewer_login.auth_user_id', VIEWER.id);
        expect(body.isOwner).toBe(true);
        expect(body.profile.id).toBe(42);
      });

      it('counts reports and distinct sites over both logins', async () => {
        const site = (id: number) => ({ id, namesite: `Site ${id}`, ab_counties: null });
        const { reportsQuery } = tables(twoLogins, [
          { id: 1, site_id: 5, inspection_date: '2026-09-01', created_at: null, sites_pa: site(5) },
          { id: 2, site_id: 5, inspection_date: '2026-09-02', created_at: null, sites_pa: site(5) },
          { id: 3, site_id: 6, inspection_date: '2026-09-03', created_at: null, sites_pa: site(6) },
        ]);

        const body = await (await GET(makeRequest({ personId: '42' }) as never)).json();

        expect(reportsQuery.in).toHaveBeenCalledWith('user_id', [OTHER_LOGIN, VIEWER.id]);
        expect(body.stats.inspectionCount).toBe(3);
        expect(body.stats.distinctSiteCount).toBe(2);
        expect(mockRpc).not.toHaveBeenCalled();
      });

      it('(1.0.7 F016g, 1.0.7 R-emptyin) counts reports credited to a person with no login, without an empty user_id.in.()', async () => {
        const credited = { ...PERSON, auth_user_id: null, person_logins: [], person_report_credits: [{ response_id: 31 }, { response_id: 32 }] };
        const { reportsQuery } = tables(credited, [
          { id: 31, site_id: 5, inspection_date: '2026-09-01', created_at: null, sites_pa: { id: 5, namesite: 'Site 5', ab_counties: null } },
          { id: 32, site_id: 6, inspection_date: '2026-09-02', created_at: null, sites_pa: { id: 6, namesite: 'Site 6', ab_counties: null } },
        ]);

        const body = await (await GET(makeRequest({ personId: '42' }) as never)).json();

        expect(reportsQuery.in).toHaveBeenCalledWith('id', [31, 32]);
        expect(reportsQuery.or).not.toHaveBeenCalled();
        expect(reportsQuery.in).not.toHaveBeenCalledWith('user_id', []);
        expect(body.stats.inspectionCount).toBe(2);
        expect(body.stats.distinctSiteCount).toBe(2);
        expect(mockGetUserById).not.toHaveBeenCalled();
      });

      it('answers 404 when the signed-in login is linked to no person', async () => {
        tables(null, []);

        const response = await GET(makeRequest({}) as never);

        expect(response.status).toBe(404);
        expect(mockAdminFrom).not.toHaveBeenCalledWith('form_responses');
      });

      it('is not the owner of a profile that none of the logins belong to', async () => {
        tables({ ...PERSON, person_logins: [{ auth_user_id: OTHER_LOGIN }] }, []);

        const body = await (await GET(makeRequest({ personId: '42' }) as never)).json();

        expect(body.isOwner).toBe(false);
      });
    });

    describe('skill and focus area options (1.0.6 AT1)', () => {
      function peopleTables(optionRows: unknown, optionError: unknown = null, profileRow: unknown = PERSON) {
        // Awaiting the builder gives the rows. makeQuery is thenable-free, so this one is.
        const optionQuery: Record<string, unknown> = {
          then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: optionRows, error: optionError }).then(resolve),
        };
        optionQuery.select = jest.fn(() => optionQuery);
        optionQuery.overrideTypes = jest.fn(() => optionQuery);
        const profileQuery = makeQuery({ data: profileRow, error: null });
        let peopleReads = 0;
        mockAdminFrom.mockImplementation((table: string) => {
          if (table !== 'people') return makeQuery({ data: [], error: null, count: 0 });
          peopleReads += 1;
          return peopleReads === 1 ? profileQuery : optionQuery;
        });
      }

      it('gives the owner the values that profiles already use, once each', async () => {
        peopleTables([
          { skills: ['Bird ID', 'bird id'], focus_areas: ['Wetlands'] },
          { skills: ['Bird ID', 'Mosses'], focus_areas: null },
        ]);

        const body = await (await GET(makeRequest({}) as never)).json();

        expect(body.options).toEqual({ skills: ['Bird ID', 'Mosses'], focusAreas: ['Wetlands'] });
      });

      it('gives the list to nobody but the owner', async () => {
        peopleTables([{ skills: ['Bird ID'], focus_areas: [] }], null, { ...PERSON, person_logins: [{ auth_user_id: 'someone-else' }] });

        const body = await (await GET(makeRequest({ personId: '99' }) as never)).json();

        expect(body.isOwner).toBe(false);
        expect(body.options).toBeUndefined();
      });

      it('still returns the profile with an empty list when the list cannot be read', async () => {
        peopleTables(null, { code: '57014', message: 'timeout' });

        const response = await GET(makeRequest({}) as never);
        const body = await response.json();

        expect(response.status).toBe(200);
        expect(body.options).toEqual({ skills: [], focusAreas: [] });
      });
    });

    it('calculates user contribution statistics and excludes archived reports (1.0.4 AT1)', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-10-25T12:00:00.000Z'));
      const peopleQuery = makeQuery({ data: PERSON, error: null });
      const historyQuery: Record<string, unknown> = {
        data: [],
        error: null,
        count: 4,
      };
      const aggregateQuery: Record<string, unknown> = {
        data: [
          {
            id: 1,
            site_id: 5,
            inspection_date: '2025-08-01',
            created_at: '2025-08-02T12:00:00.000Z',
            sites_pa: { id: 5, namesite: 'Beaver Hills', ab_counties: { id: 9, county: 'Strathcona County' } },
          },
          {
            id: 2,
            site_id: 5,
            inspection_date: '2026-09-12',
            created_at: '2026-09-13T12:00:00.000Z',
            sites_pa: { id: 5, namesite: 'Beaver Hills', ab_counties: { id: 9, county: 'Strathcona County' } },
          },
          {
            id: 3,
            site_id: 6,
            inspection_date: '2026-10-22',
            created_at: '2026-10-23T12:00:00.000Z',
            sites_pa: { id: 6, namesite: 'Duck Lake', ab_counties: { id: 10, county: 'Parkland County' } },
          },
          {
            id: 4,
            site_id: 7,
            inspection_date: null,
            created_at: '2026-10-24T12:00:00.000Z',
            sites_pa: { id: 7, namesite: 'Elk Island', ab_counties: null },
          },
        ],
        error: null,
      };
      [historyQuery, aggregateQuery].forEach((query) => {
        ['select', 'eq', 'not', 'is', 'in', 'order', 'range', 'limit', 'overrideTypes'].forEach((method) => {
          query[method] = jest.fn(() => query);
        });
      });
      let responseQueryCount = 0;
      mockAdminFrom.mockImplementation((table: string) => {
        if (table !== 'form_responses') return peopleQuery;
        responseQueryCount += 1;
        return [historyQuery, aggregateQuery][responseQueryCount - 1] ?? aggregateQuery;
      });

      const response = await GET(makeRequest({ personId: '42' }) as never);
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body.stats).toEqual({
        inspectionCount: 4,
        // Sites 5, 6 and 7, counted from the reports themselves (1.0.7).
        distinctSiteCount: 3,
        topSite: { name: 'Beaver Hills', visitCount: 2 },
        mostRecentSite: { name: 'Elk Island', inspectionDate: '2026-10-24T12:00:00.000Z' },
        reportsThisYear: 3,
        accountCreatedAt: '2024-06-15T12:00:00.000Z',
        countyCount: 2,
        topCounty: { name: 'Strathcona County', reportCount: 2 },

      });
      expect(aggregateQuery.select).toHaveBeenCalledWith(
        'id, site_id, inspection_date, created_at, inspection_no, sites_pa(id, namesite, sir_points, is_active, archived_at, ab_counties(id, county))',
        undefined,
      );
    });

    it('(2.0.4 AT3) keeps visit counts for an archived site and leaves out a deleted site', async () => {
      const peopleQuery = makeQuery({ data: PERSON, error: null });
      const historyQuery: Record<string, unknown> = { data: [], error: null, count: 3 };
      const aggregateQuery: Record<string, unknown> = {
        data: [
          {
            id: 1,
            site_id: 5,
            inspection_date: '2026-09-01',
            created_at: null,
            sites_pa: { id: 5, namesite: 'Duck Lake', archived_at: '2026-10-08T20:00:00.000Z', ab_counties: null },
          },
          {
            id: 2,
            site_id: 5,
            inspection_date: '2026-09-02',
            created_at: null,
            sites_pa: { id: 5, namesite: 'Duck Lake', archived_at: '2026-10-08T20:00:00.000Z', ab_counties: null },
          },
          // The site delete keeps this report and sets site_id and the joined site to null.
          {
            id: 3,
            site_id: null,
            inspection_date: '2026-09-03',
            created_at: null,
            sites_pa: null,
          },
        ],
        error: null,
      };
      [historyQuery, aggregateQuery].forEach((query) => {
        ['select', 'eq', 'not', 'is', 'in', 'order', 'range', 'limit', 'overrideTypes'].forEach((method) => {
          query[method] = jest.fn(() => query);
        });
      });
      let responseQueryCount = 0;
      mockAdminFrom.mockImplementation((table: string) => {
        if (table !== 'form_responses') return peopleQuery;
        responseQueryCount += 1;
        return responseQueryCount === 1 ? historyQuery : aggregateQuery;
      });

      const body = await (await GET(makeRequest({ personId: '42' }) as never)).json();

      expect(body.stats.inspectionCount).toBe(3);
      expect(body.stats.distinctSiteCount).toBe(1);
      expect(body.stats.topSite).toEqual({ name: 'Duck Lake', visitCount: 2 });
    });

    it('answers 500 when the contribution statistics cannot be loaded (1.0.4 AT1)', async () => {
      const peopleQuery = makeQuery({ data: PERSON, error: null });
      const historyQuery: Record<string, unknown> = { data: [], error: null, count: 0 };
      const aggregateQuery: Record<string, unknown> = { data: null, error: { message: 'boom' } };
      [historyQuery, aggregateQuery].forEach((query) => {
        ['select', 'eq', 'not', 'is', 'in', 'order', 'range', 'limit', 'overrideTypes'].forEach((method) => {
          query[method] = jest.fn(() => query);
        });
      });
      let responseQueryCount = 0;
      mockAdminFrom.mockImplementation((table: string) => {
        if (table !== 'form_responses') return peopleQuery;
        responseQueryCount += 1;
        return responseQueryCount === 1 ? historyQuery : aggregateQuery;
      });

      const response = await GET(makeRequest({ personId: '42' }) as never);
      const body = await response.json();

      expect(response.status).toBe(500);
      expect(body.error).toBe('Unable to load profile activity.');
    });

    it('adds SIR and photo points and shows how each was earned (1.0.5 AT1, AT2, AT3)', async () => {
      const peopleQuery = makeQuery({ data: PERSON, error: null });
      const historyQuery: Record<string, unknown> = { data: [], error: null, count: 0 };
      const aggregateQuery: Record<string, unknown> = {
        data: [
          {
            id: 1,
            site_id: 5,
            inspection_date: '2026-09-12',
            created_at: null,
            inspection_no: '2026-001',
            sites_pa: {
              id: 5,
              namesite: 'Beaver Hills Sample',
              sir_points: 3,
              ab_counties: { id: 10, county: 'Beaver County' },
            },
          },
          {
            id: 2,
            site_id: 6,
            inspection_date: '2026-09-10',
            created_at: null,
            inspection_no: '2026-002',
            sites_pa: {
              id: 6,
              namesite: 'Elk Island Sample',
              sir_points: 8,
              ab_counties: { id: 11, county: 'Elk County' },
            },
          },
        ],
        error: null,
      };
      const photosQuery: Record<string, unknown> = {
        data: [
          {
            id: 21,
            site_id: 6,
            created_at: '2026-09-13T12:00:00.000Z',
            date: '2026-09-13',
            sites_pa: { id: 6, namesite: 'Elk Island Sample' },
          },
        ],
        error: null,
      };
      [historyQuery, aggregateQuery, photosQuery].forEach((query) => {
        ['select', 'eq', 'not', 'is', 'in', 'order', 'range', 'limit', 'overrideTypes'].forEach((method) => {
          query[method] = jest.fn(() => query);
        });
      });
      let responseQueryCount = 0;
      mockAdminFrom.mockImplementation((table: string) => {
        if (table === 'people') return peopleQuery;
        if (table === 'homepage_image_uploads') return photosQuery;
        responseQueryCount += 1;
        return [historyQuery, aggregateQuery][responseQueryCount - 1] ?? aggregateQuery;
      });

      const response = await GET(makeRequest({ personId: '42' }) as never);
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body.activityPoints.total).toBe(13);
      expect(body.activityPoints.recent).toEqual([
        expect.objectContaining({ action: 'photo', siteName: 'Elk Island Sample', points: 2, date: '2026-09-13' }),
        expect.objectContaining({ action: 'sir', siteName: 'Beaver Hills Sample', points: 3, date: '2026-09-12', inspectionNo: '2026-001' }),
        expect.objectContaining({ action: 'sir', siteName: 'Elk Island Sample', points: 8, date: '2026-09-10', inspectionNo: '2026-002' }),
      ]);
      expect(photosQuery.select).toHaveBeenCalledWith('id, created_at, date, sites_pa(id, namesite, is_active, archived_at)');
      // Photos from every login of the person count (1.0.7 AT8).
      expect(photosQuery.in).toHaveBeenCalledWith('user_id', [VIEWER.id]);
      expect(photosQuery.not).toHaveBeenCalledWith('site_id', 'is', null);
      expect(aggregateQuery.is).toHaveBeenCalledWith('archived_at', null);
      expect(aggregateQuery.eq).toHaveBeenCalledWith('is_active', true);

      // After archive and delete, the filtered queries no longer return those rows.
      aggregateQuery.data = (aggregateQuery.data as unknown[]).slice(0, 1);
      photosQuery.data = [];
      responseQueryCount = 0;
      const after = await GET(makeRequest({ personId: '42' }) as never);
      expect((await after.json()).activityPoints).toEqual({
        total: 3,
        recent: [expect.objectContaining({ key: 'sir-1' })],
      });
    });

    it('keeps points and photo ownership private on another person’s profile (1.0.5 AT3 failure)', async () => {
      const otherPerson = {
        ...PERSON,
        auth_user_id: '22222222-2222-2222-2222-222222222222',
        person_logins: [{ auth_user_id: '22222222-2222-2222-2222-222222222222' }],
      };
      const peopleQuery = makeQuery({ data: otherPerson, error: null });
      const reportsQuery = makeQuery({
        data: [{ id: 8, site_id: 5, sites_pa: { id: 5, namesite: 'Elk Island', sir_points: 8 } }],
        error: null,
        count: 1,
      });
      mockAdminFrom.mockImplementation((table: string) => table === 'people' ? peopleQuery : reportsQuery);

      const response = await GET(makeRequest({ personId: '42' }) as never);
      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.isOwner).toBe(false);
      expect(body).not.toHaveProperty('activityPoints');
      expect(mockAdminFrom).not.toHaveBeenCalledWith('homepage_image_uploads');
      expect((reportsQuery.select as jest.Mock).mock.calls.every(([columns]) => !columns.includes('sir_points'))).toBe(true);
    });

    it('answers 500 when the photo points cannot be loaded (1.0.5 AT2 failure)', async () => {
      const peopleQuery = makeQuery({ data: PERSON, error: null });
      const historyQuery: Record<string, unknown> = { data: [], error: null, count: 0 };
      const aggregateQuery: Record<string, unknown> = { data: [], error: null };
      const photosQuery: Record<string, unknown> = { data: null, error: { message: 'boom' } };
      [historyQuery, aggregateQuery, photosQuery].forEach((query) => {
        ['select', 'eq', 'not', 'is', 'in', 'order', 'range', 'limit', 'overrideTypes'].forEach((method) => {
          query[method] = jest.fn(() => query);
        });
      });
      let responseQueryCount = 0;
      mockAdminFrom.mockImplementation((table: string) => {
        if (table === 'people') return peopleQuery;
        if (table === 'homepage_image_uploads') return photosQuery;
        responseQueryCount += 1;
        return [historyQuery, aggregateQuery][responseQueryCount - 1] ?? aggregateQuery;
      });

      const response = await GET(makeRequest({ personId: '42' }) as never);
      const body = await response.json();

      expect(response.status).toBe(500);
      expect(body.error).toBe('Unable to load profile activity.');
    });

    it('flags unavailable sites and removes reports for deleted sites', async () => {
      const peopleQuery = makeQuery({ data: PERSON, error: null });
      // The route awaits the form_responses query directly, so the mock carries the result.
      const responsesResult = {
        data: [
          { id: 7, site_id: 5, inspection_date: '2026-09-12', created_at: null, sites_pa: { id: 5, namesite: 'Beaver Hills', archived_at: null } },
          { id: 8, site_id: 6, inspection_date: '2026-09-01', created_at: null, sites_pa: { id: 6, namesite: 'Duck Lake', archived_at: '2026-10-08T20:00:00.000Z' } },
          { id: 10, site_id: 7, inspection_date: '2026-08-15', created_at: null, sites_pa: { id: 7, namesite: 'Elk Island', archived_at: null, is_active: false } },
          { id: 9, site_id: null, inspection_date: '2026-08-01', created_at: null, sites_pa: null },
        ],
        error: null,
        count: 3,
      };
      const responsesQuery: Record<string, unknown> = { ...responsesResult };
      ['select', 'eq', 'not', 'is', 'in', 'order', 'range', 'limit', 'overrideTypes'].forEach((method) => {
        responsesQuery[method] = jest.fn(() => responsesQuery);
      });
      mockAdminFrom.mockImplementation((table: string) =>
        table === 'form_responses' ? responsesQuery : peopleQuery
      );

      const response = await GET(makeRequest({ personId: '42' }) as never);
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(responsesQuery.select).toHaveBeenCalledWith(
        'id, site_id, inspection_date, created_at, sites_pa(id, namesite, archived_at, is_active)',
        { count: 'exact' }
      );
      expect(responsesQuery.order).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(responsesQuery.order).toHaveBeenCalledWith('id', { ascending: false });
      expect(responsesQuery.is).toHaveBeenCalledWith('archived_at', null);
      expect(responsesQuery.not).toHaveBeenCalledWith('site_id', 'is', null);
      expect(body.history).toEqual([
        { id: 7, siteId: 5, siteName: 'Beaver Hills', siteSlug: 'Beaver Hills', date: '2026-09-12', canOpen: true, siteArchived: false, siteInactive: false, inspectionDate: '2026-09-12' },
        { id: 8, siteId: 6, siteName: 'Duck Lake', siteSlug: 'Duck Lake', date: '2026-09-01', canOpen: false, siteArchived: true, siteInactive: false, inspectionDate: '2026-09-01' },
        // US 2.0.3 (M25): a deactivated site is flagged so the profile does not link to it.
        { id: 10, siteId: 7, siteName: 'Elk Island', siteSlug: 'Elk Island', date: '2026-08-15', canOpen: false, siteArchived: false, siteInactive: true, inspectionDate: '2026-08-15' },
      ]);
    });

    describe('page', () => {
      // A form_responses query whose final await gives `result`.
      function responsesQuery(result: Record<string, unknown>) {
        const query: Record<string, unknown> = { ...result };
        ['select', 'eq', 'not', 'is', 'in', 'order', 'range', 'limit', 'overrideTypes'].forEach((method) => {
          query[method] = jest.fn(() => query);
        });
        return query;
      }

      function mockResponses(...queries: Record<string, unknown>[]) {
        const peopleQuery = makeQuery({ data: PERSON, error: null });
        const emptyAggregate = responsesQuery({ data: [], error: null, count: 0 });
        mockAdminFrom.mockImplementation((table: string) =>
          table === 'form_responses' ? (queries.shift() ?? emptyAggregate) : peopleQuery
        );
      }

      it('reads the requested page', async () => {
        const page = responsesQuery({ data: [], error: null, count: 14 });
        mockResponses(page);

        const response = await GET(makeRequest({ personId: '42', page: '2' }) as never);

        expect(response.status).toBe(200);
        expect(page.range).toHaveBeenCalledWith(10, 19);
        expect((await response.json()).pagination).toEqual({ page: 2, pageSize: 10, total: 14 });
      });

      it.each(['abc', '0', '-3'])('reads the first page for page=%s, as before', async (value) => {
        const page = responsesQuery({ data: [], error: null, count: 14 });
        mockResponses(page);

        const response = await GET(makeRequest({ personId: '42', page: value }) as never);

        expect(response.status).toBe(200);
        expect(page.range).toHaveBeenCalledWith(0, 9);
      });

      it('caps a huge page so PostgREST never gets an offset like 1e+21', async () => {
        const page = responsesQuery({ data: [], error: null, count: 14 });
        mockResponses(page);

        await GET(makeRequest({ personId: '42', page: '99999999999999999999' }) as never);

        const [from] = (page.range as jest.Mock).mock.calls[0];
        expect(Number.isSafeInteger(from)).toBe(true);
        expect(String(from)).not.toContain('e');
      });

      it('answers 200 with an empty history for a page past the last report', async () => {
        // PostgREST refuses an offset past the last row with PGRST103 and sends no count.
        const page = responsesQuery({ data: null, error: { code: 'PGRST103', message: 'Requested range not satisfiable' }, count: null });
        const total = responsesQuery({ data: null, error: null, count: 14 });
        mockResponses(page, responsesQuery({ data: [], error: null, count: 0 }), total);

        const response = await GET(makeRequest({ personId: '42', page: '5' }) as never);
        const body = await response.json();

        expect(response.status).toBe(200);
        expect(total.select).toHaveBeenCalledWith('id', { count: 'exact', head: true });
        expect(total.is).toHaveBeenCalledWith('archived_at', null);
        expect(body.history).toEqual([]);
        expect(body.pagination).toEqual({ page: 5, pageSize: 10, total: 14 });
        expect(body.stats.inspectionCount).toBe(14);
      });

      it('still answers 500 when the history query fails for another reason', async () => {
        mockResponses(responsesQuery({ data: null, error: { code: 'XX000', message: 'boom' }, count: null }));

        const response = await GET(makeRequest({ personId: '42', page: '5' }) as never);

        expect(response.status).toBe(500);
      });

      it('answers 500 when the count after PGRST103 fails', async () => {
        mockResponses(
          responsesQuery({ data: null, error: { code: 'PGRST103', message: 'Requested range not satisfiable' }, count: null }),
          responsesQuery({ data: null, error: { code: 'XX000', message: 'boom' }, count: null }),
        );

        const response = await GET(makeRequest({ personId: '42', page: '5' }) as never);

        expect(response.status).toBe(500);
      });
    });

    it('returns the person\'s contact details, with blanks as null (1.0.1 AT1)', async () => {
      mockAdminFrom.mockReturnValue(
        makeQuery({ data: { ...PERSON, socials: { email: 'jamie@example.com', x: null } }, error: null }),
      );

      const response = await GET(makeRequest({ personId: '42' }) as never);
      const body = await response.json();

      expect(body.profile.socials.email).toBe('jamie@example.com');
      expect(body.profile.socials.linkedin).toBeNull();
    });

    it('answers 401 when nobody is signed in', async () => {
      mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

      const response = await GET(makeRequest({}) as never);

      expect(response.status).toBe(401);
    });

    it.each([{}, { authenticated: false }])('answers 403 and reads nothing for an account that is not approved: %j', async (appMetadata) => {
      mockGetUser.mockResolvedValue({ data: { user: { id: VIEWER.id, app_metadata: appMetadata } }, error: null });

      const response = await GET(makeRequest({ personId: '42' }) as never);

      expect(response.status).toBe(403);
      expect(createServerSupabase).not.toHaveBeenCalled();
    });
  });

  describe('PATCH', () => {
    const validBody = { displayName: 'Jamie R.', skills: ['Bird ID'], focusAreas: ['Wetlands'] };

    it('writes with the signed-in client so the database applies the rules (1.0.2 AT2)', async () => {
      const updateQuery = makeQuery({ data: { ...PERSON, display_name: 'Jamie R.' }, error: null });
      const sessionFrom = jest.fn().mockReturnValue(updateQuery);
      (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: mockGetUser }, rpc: mockSessionRpc, from: sessionFrom });

      const response = await PATCH(makeRequest({}, validBody) as never);
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(sessionFrom).toHaveBeenCalledWith('people');
      expect(updateQuery.update).toHaveBeenCalledWith({
        display_name: 'Jamie R.',
        skills: ['Bird ID'],
        focus_areas: ['Wetlands'],
      });
      expect(body.profile.displayName).toBe('Jamie R.');
      expect(createServerSupabase).not.toHaveBeenCalled();
    });

    it('(1.0.7 AT8) edits the person of the signed-in login, whichever login it is', async () => {
      const updateQuery = makeQuery({ data: PERSON, error: null });
      (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: mockGetUser }, rpc: mockSessionRpc, from: jest.fn(() => updateQuery) });

      const response = await PATCH(makeRequest({}, validBody) as never);

      expect(response.status).toBe(200);
      expect(mockSessionRpc).toHaveBeenCalledWith('current_person_id');
      expect(updateQuery.eq).toHaveBeenCalledWith('id', 42);
      expect(updateQuery.eq).not.toHaveBeenCalledWith('auth_user_id', expect.anything());
    });

    it('(1.0.7 AT8) answers 404 and writes nothing for a login linked to no person', async () => {
      mockSessionRpc.mockResolvedValue({ data: null, error: null });
      const sessionFrom = jest.fn();
      (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: mockGetUser }, rpc: mockSessionRpc, from: sessionFrom });

      const response = await PATCH(makeRequest({}, validBody) as never);

      expect(response.status).toBe(404);
      expect(sessionFrom).not.toHaveBeenCalled();
    });

    it('saves contact details for the signed-in person only (1.0.2 AT1)', async () => {
      const updateQuery = makeQuery({ data: PERSON, error: null });
      const socialsQuery = { upsert: jest.fn().mockResolvedValue({ error: null }) };
      const sessionFrom = jest.fn((table: string) => (table === 'socials' ? socialsQuery : updateQuery));
      (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: mockGetUser }, rpc: mockSessionRpc, from: sessionFrom });

      const response = await PATCH(
        makeRequest({}, { ...validBody, socials: { email: 'jamie@example.com', website: '' } }) as never,
      );
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(socialsQuery.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ person_id: 42, email: 'jamie@example.com', website: null }),
        { onConflict: 'person_id' },
      );
      expect(body.profile.socials.email).toBe('jamie@example.com');
    });

    it('returns the saved profile with the error when only the contact details fail (1.0.2 AT4)', async () => {
      const updateQuery = makeQuery({ data: { ...PERSON, display_name: 'Jamie R.' }, error: null });
      const socialsQuery = { upsert: jest.fn().mockResolvedValue({ error: { message: 'rls' } }) };
      const sessionFrom = jest.fn((table: string) => (table === 'socials' ? socialsQuery : updateQuery));
      (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: mockGetUser }, rpc: mockSessionRpc, from: sessionFrom });

      const response = await PATCH(
        makeRequest({}, { ...validBody, socials: { email: 'jamie@example.com' } }) as never,
      );
      const body = await response.json();

      expect(response.status).toBe(500);
      expect(body.error).toMatch(/contact details were not/);
      expect(body.profile).toEqual({ id: 42, displayName: 'Jamie R.', skills: ['Bird ID'], focusAreas: ['Wetlands'] });
    });

    it('rejects a blank contact email and writes nothing (1.0.2 AT3)', async () => {
      const sessionFrom = jest.fn();
      (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: mockGetUser }, rpc: mockSessionRpc, from: sessionFrom });

      const response = await PATCH(makeRequest({}, { ...validBody, socials: { email: '  ' } }) as never);
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error).toBe('Email is required.');
      expect(sessionFrom).not.toHaveBeenCalled();
    });

    it('rejects a non-https link and writes nothing', async () => {
      const sessionFrom = jest.fn();
      (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: mockGetUser }, rpc: mockSessionRpc, from: sessionFrom });

      const response = await PATCH(makeRequest({}, { ...validBody, socials: { x: 'javascript:alert(1)' } }) as never);

      expect(response.status).toBe(400);
      expect(sessionFrom).not.toHaveBeenCalled();
    });

    it('leaves contact details alone when the request has none', async () => {
      const updateQuery = makeQuery({ data: PERSON, error: null });
      const sessionFrom = jest.fn().mockReturnValue(updateQuery);
      (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: mockGetUser }, rpc: mockSessionRpc, from: sessionFrom });

      await PATCH(makeRequest({}, validBody) as never);

      expect(sessionFrom).not.toHaveBeenCalledWith('socials');
    });

    it('answers 401 when nobody is signed in (1.0.2 AT1)', async () => {
      mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

      const response = await PATCH(makeRequest({}, validBody) as never);

      expect(response.status).toBe(401);
    });

    it('rejects a display name of 30 characters because the database stops at 29 (1.0.2 AT3)', async () => {
      const thirtyCharacters = 'x'.repeat(30);
      const response = await PATCH(makeRequest({}, { ...validBody, displayName: thirtyCharacters }) as never);
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error).toBe('Display name must be between 1 and 29 characters.');
    });

    it('accepts a display name of 29 characters (1.0.2 AT4)', async () => {
      const updateQuery = makeQuery({ data: PERSON, error: null });
      (createClient as jest.Mock).mockResolvedValue({ auth: { getUser: mockGetUser }, rpc: mockSessionRpc, from: jest.fn(() => updateQuery) });

      const response = await PATCH(makeRequest({}, { ...validBody, displayName: 'x'.repeat(29) }) as never);

      expect(response.status).toBe(200);
    });

    it('rejects more than twelve skills (1.0.2 AT6)', async () => {
      const manySkills = Array.from({ length: 13 }, (_, index) => `Skill ${index}`);
      const response = await PATCH(makeRequest({}, { ...validBody, skills: manySkills }) as never);
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error).toBe('Skills must contain no more than 12 entries.');
    });
  });
});
