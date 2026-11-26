/** @jest-environment node */

import { PostgrestClient } from '@supabase/postgrest-js';
import { REPORT_PAGE_SIZE, readReportList } from '@/lib/reportList';
import { readReportPage } from '@/lib/api/v1/server/reportList';
import { listReportsPage } from '@/lib/api/v1/server/reports';
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import { getAllSiteReportsPage, getSiteReportPage } from '@/utils/supabase/reports';
import type { Caller } from '@/lib/api/v1/server/auth';

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));

const owner: Caller = { userId: '00000000-0000-0000-0000-000000000001', isAdmin: false, email: null };
const other: Caller = { ...owner, userId: '00000000-0000-0000-0000-000000000002' };
const admin: Caller = { ...other, isAdmin: true };

const selection = 'id, inspection_date, created_at, sites_pa!inner(id, namesite)';
const sameDate = '2026-10-24';
const dates = Array.from({ length: 45 }, (_, index) => ({
  id: index + 1,
  inspection_date: index % 3 ? sameDate : null,
  created_at: `${sameDate}T12:00:00+00:00`,
}));

const fetchMock = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit?]>();
const responses: URLSearchParams[] = [];

function reply(rows: unknown[], init?: RequestInit, count = rows.length) {
  const contentRange = { 'Content-Range': `*/${count}`, 'Content-Type': 'application/json' };
  return new Response(init?.method === 'HEAD' ? null : JSON.stringify(rows), { headers: contentRange });
}

beforeEach(() => {
  fetchMock.mockReset();
  responses.length = 0;
  jest.mocked(createServerSupabase).mockReturnValue(
    new PostgrestClient('https://reports.test', { fetch: fetchMock, retry: false }) as unknown as ReturnType<typeof createServerSupabase>,
  );
});

function page(caller: Caller, search = '', scope: Parameters<typeof readReportPage>[1] = { view: 'v2' }) {
  const view = scope.view === 'classic-site' ? 'site' : scope.view === 'classic' ? 'all' : 'yours';
  const filter = readReportList(new URLSearchParams(search), view);
  const fields = scope.view === 'classic' ? selection.replace('!inner', '') : selection;
  return readReportPage(caller, scope, fields, filter, [13]);
}

it.each(['newest', 'oldest'])('returns the %s page in stable date and ID order (#374 AT1, AT2)', async (sort) => {
  fetchMock.mockImplementation(async (input, init) => {
    const params = new URL(String(input)).searchParams;
    responses.push(params);
    const legacy = params.get('inspection_date') === 'is.null';
    const rows = dates.filter((row) => (row.inspection_date === null) === legacy);
    if (params.get('order')?.endsWith('id.desc')) rows.reverse();
    const offset = Number(params.get('offset'));
    const limit = Number(params.get('limit'));
    return reply(rows.slice(offset, offset + limit), init, rows.length);
  });

  const expected = [...dates].sort((left, right) => {
    const order = Number(left.inspection_date === null) - Number(right.inspection_date === null) || left.id - right.id;
    return sort === 'oldest' ? order : -order;
  }).map(({ id }) => id);
  const pages = [];
  for (const requested of [1, 2, 3, 100]) pages.push(await page(owner, `who=all&sort=${sort}&page=${requested}`));
  expect(pages.map(({ page, items, total }) => [page, items.length, total])).toEqual([
    [1, 20, 45], [2, 20, 45], [3, 5, 45], [3, 5, 45],
  ]);
  expect(pages.slice(0, 3).flatMap(({ items }) => items.map(({ id }) => id))).toEqual(expected);
  expect(responses.every((params) => Number(params.get('limit')) <= REPORT_PAGE_SIZE)).toBe(true);
});

it.each([
  ['site=River%2C%20Lake', 'sites_pa.namesite', 'imatch.River, Lake'],
  ['q=R-17', 'or', '(inspection_no.imatch."R-17",site_id.in.(7),search_steward.not.is.null,and(user_id.eq.' + owner.userId + ',search_steward_owner.not.is.null))'],
  ['steward=Robin', 'filter_steward.question_id', 'in.(13)'],
  ['from=2026-10-24', 'inspection_date', 'gte.2026-10-24'],
  ['to=2026-10-24', 'inspection_date', 'lte.2026-10-24'],
])('uses %s for the page and count, with a match and no match (#374 AT2, AT4)', async (search, field, value) => {
  for (const matches of [true, false]) {
    const fixture = dates[1];
    const inspected: string[] = [];
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (/\/person_(logins|report_credits)$/.test(url.pathname)) return reply([], init);
      if (url.pathname.endsWith('/sites_pa')) return reply([{ id: 7 }], init);
      const params = url.searchParams;
      if (params.get('inspection_date') === 'is.null') return reply([], init);
      inspected.push(init?.method ?? 'GET');
      expect(params.getAll(field)).toContain(value);
      expect(params.get('is_active')).toBe('eq.true');
      expect(params.get('archived_at')).toBe('is.null');
      expect(params.get('sites_pa.archived_at')).toBe('is.null');
      return reply(matches ? [fixture] : [], init);
    });
    const result = await page(owner, search + '&who=all');
    expect(result).toMatchObject({ total: matches ? 1 : 0, items: matches ? [fixture] : [] });
    expect(inspected).toEqual(matches ? ['HEAD', 'GET'] : ['HEAD']);
  }
});

describe.each([
  { view: 'classic' } as const,
  { view: 'classic-site', siteId: 5 } as const,
  { view: 'v2', siteSlug: 'River Lake', includeInactive: true } as const,
])('steward filters for $view', (scope) => {
  it.each([owner, other, admin])('scopes hidden names and counts for caller %j (#374 AT2, AT4)', async (caller) => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (/\/person_(logins|report_credits)$/.test(url.pathname)) return reply([], init);
      const params = url.searchParams;
      if (scope.view === 'v2') expect(params.get('sites_pa.namesite')).toBe('eq.River Lake');
      if (scope.view === 'classic-site') expect(params.get('site_id')).toBe('eq.5');
      expect(params.get('is_active')).toBe(scope.view === 'v2' && caller.isAdmin ? null : 'eq.true');
      expect(params.get('archived_at')).toBe('is.null');
      const condition = params.get('or');
      const ownerMatch = condition?.includes(`user_id.eq.${owner.userId},filter_steward_owner.not.is.null`);
      expect(params.getAll('filter_steward.or').some((filter) => filter.includes('is_hidden'))).toBe(!caller.isAdmin);
      const match = (ownerMatch || caller.isAdmin) && params.get('inspection_date') !== 'is.null';
      return reply(match ? [dates[1]] : [], init);
    });

    const result = await page(caller, 'steward=Hidden%20name&who=all', scope);
    expect(result.total).toBe(caller === other ? 0 : 1);
    expect(result.items).toHaveLength(caller === other ? 0 : 1);
  });
});

describe.each([
  { view: 'classic', read: getAllSiteReportsPage },
  { view: 'classic-site', read: (search: string) => getSiteReportPage(5, search) },
])('$view steward action', ({ view, read }) => {
  it.each([
    { term: 'Linked name', login: true, rows: [dates[1]] },
    { term: 'Guest name', login: false, rows: [dates[1]] },
    { term: 'No match', login: false, rows: [] },
  ])('uses linked names and the same Q13 filter for $term (#374 AT2)', async ({ term, login, rows }) => {
    jest.mocked(createClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: {
        id: owner.userId, app_metadata: { authenticated: true },
      } }, error: null }) },
    } as unknown as Awaited<ReturnType<typeof createClient>>);

    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      const params = url.searchParams;
      if (url.pathname.endsWith('/questions')) {
        const stewardQuestion = params.get('"question key"') === 'like.Q13%';
        return reply(stewardQuestion ? [{ id: 13 }] : [], init);
      }
      if (url.pathname.endsWith('/person_report_credits')) return reply([], init);
      if (url.pathname.endsWith('/person_logins')) {
        expect(params.get('people.display_name')).toBe(`imatch.${term}`);
        return reply(login ? [{ auth_user_id: owner.userId }] : [], init);
      }
      if (params.get('inspection_date') === 'is.null') return reply([], init);
      expect(params.get('site_id')).toBe(view === 'classic-site' ? 'eq.5' : null);
      expect(params.get('filter_steward.question_id')).toBe('in.(13)');
      expect(params.getAll('filter_steward.or')).toContain(
        `(obs_comm.imatch."${term}",and(obs_comm.is.null,obs_value.imatch."${term}"))`,
      );
      expect(params.get('or')).toContain('filter_steward.not.is.null');
      expect(params.get('or')?.includes(`user_id.in.(${owner.userId})`)).toBe(login);
      return reply(rows.map((row) => ({ ...row, answers: [] })), init);
    });

    const result = await read(new URLSearchParams({ steward: term }).toString());
    expect(result.total).toBe(rows.length);
    expect(result.items.map(({ id }) => id)).toEqual(rows.map(({ id }) => id));
    expect(fetchMock.mock.calls.some(([input]) => new URL(String(input)).pathname.endsWith('/person_logins'))).toBe(true);
  });
});

it('combines the classic all-reports site filter with the report scope (#374 AT2)', async () => {
  for (const matches of [true, false]) {
    fetchMock.mockImplementation(async (input, init) => {
      const params = new URL(String(input)).searchParams;
      expect(params.get('sites_pa.namesite')).toBe('imatch.River Lake');
      expect(params.get('sites_pa')).toBe('not.is.null');
      expect(params.get('is_active')).toBe('eq.true');
      expect(params.get('archived_at')).toBe('is.null');
      return reply(matches && params.get('inspection_date') !== 'is.null' ? [dates[1]] : [], init);
    });
    const result = await page(owner, 'site=River+Lake', { view: 'classic' });
    expect(result).toMatchObject({ total: matches ? 1 : 0, items: matches ? [dates[1]] : [] });
  }
});

it('uses the logged-in owner for Yours and matches linked names through person_logins (#374 AT2)', async () => {
  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/person_report_credits')) return reply([], init);
    if (url.pathname.endsWith('/person_logins')) {
      expect(url.searchParams.get('people.display_name')).toBe('imatch.Robin \\(steward\\)');
      return reply([{ auth_user_id: owner.userId }], init);
    }
    expect(url.searchParams.get('user_id')).toBe(`eq.${owner.userId}`);
    expect(url.searchParams.get('or')).toContain(`user_id.in.(${owner.userId})`);
    return reply([], init);
  });
  await expect(page(owner, 'steward=Robin%20(steward)')).resolves.toMatchObject({ total: 0 });
});

describe('#504 search by the name of a person with credited reports', () => {
  // Fake form_responses: report 2 is credited to Pat Doe (no login) and visible; report 3 is credited to Pat Doe but
  // inactive, so the visible-report rules drop it, as the merge preview count does not.
  const reports = [
    { ...dates[1], is_active: true },
    { ...dates[2], is_active: false },
  ];
  beforeEach(() => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      const params = url.searchParams;
      if (url.pathname.endsWith('/person_logins')) return reply([], init);
      if (url.pathname.endsWith('/sites_pa')) return reply([], init); // no site is named after a person
      if (url.pathname.endsWith('/person_report_credits')) {
        const matches = /^imatch\.(pat|doe|pat doe)$/i.test(params.get('people.display_name') ?? '');
        return reply(matches ? [{ response_id: 2 }, { response_id: 3 }] : [], init);
      }
      if (params.get('inspection_date') === 'is.null') return reply([], init);
      expect(params.get('is_active')).toBe('eq.true');
      if (params.get('user_id')) return reply([], init); // credited reports have no login
      const credited = /[(,]id\.in\.\(([\d,]+)\)/.exec(params.get('or') ?? '')?.[1].split(',').map(Number) ?? [];
      return reply(reports.filter((row) => row.is_active && credited.includes(row.id)), init);
    });
  });

  it.each(['q=Pat', 'q=pat%20doe', 'steward=Doe'])('finds the visible credited report with %s', async (search) => {
    const result = await page(other, `${search}&who=all`);
    expect(result).toMatchObject({ total: 1, items: [reports[0]] });
  });

  it.each([
    ['initials, which are not a supported search term', 'q=PD&who=all'],
    ['the Mine filter, which keeps only the caller’s own login reports', 'q=Pat'],
  ])('excludes the credited reports for %s', async (_label, search) => {
    const result = await page(other, search);
    expect(result).toMatchObject({ total: 0, items: [] });
  });
});

it('uses safe defaults for malformed URL parameters and rejects a reversed date range (#374 AT3, AT4)', async () => {
  expect(readReportList(new URLSearchParams('page=-2&sort=sideways&from=2026-02-30&to=no&who=owner&steward=%00'), 'yours'))
    .toMatchObject({ page: 1, sort: 'newest', from: '', to: '', who: 'mine', steward: '' });
  expect(readReportList(new URLSearchParams('page=1e3&site=other&q=other'), 'site'))
    .toMatchObject({ page: 1, site: '', q: '', who: 'all' });
  await expect(page(owner, 'from=2026-10-25&to=2026-10-24')).resolves.toMatchObject({ total: 0, items: [] });
  expect(fetchMock).not.toHaveBeenCalled();
});

it('refuses token access to personal report filters before reading the database (#374 AT2)', async () => {
  const token = { id: 1, name: 'Export', expiresAt: '2026-12-31' };
  await expect(listReportsPage({ ...admin, token }, new URLSearchParams('steward=Hidden'))).rejects.toMatchObject({ status: 403 });
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([owner, other, admin])('hydrates only the selected reports and hides private answers for caller %j (#374 AT1, AT4)', async (caller) => {
  const row = { ...dates[1], user_id: owner.userId, site_id: 5, sites_pa: { id: 5, namesite: 'River Lake' } };
  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/questions')) {
      return reply([{ id: url.searchParams.get('"question key"')?.startsWith('like.Q31') ? 31 : 13 }], init);
    }
    if (url.pathname.endsWith('/answers')) {
      expect(url.searchParams.get('response_id')).toBe('in.(2)');
      return reply([{ response_id: row.id, question_id: 13, obs_comm: 'Private name', is_hidden: true }], init);
    }
    if (/\/person_(logins|report_credits)$/.test(url.pathname)) return reply([], init);
    return reply(url.searchParams.get('inspection_date') === 'is.null' ? [] : [row], init);
  });

  const result = await listReportsPage(caller, new URLSearchParams('who=all'));
  expect(result.total).toBe(1);
  expect(result.items[0].stewardName).toBe(caller === other ? null : 'Private name');
  expect(result.items[0].isOwn).toBe(caller === owner);
  expect(result.items[0].answers).toBeUndefined();
});

it.each([
  { caller: admin, search: 'who=all&inactiveSites=1', inactiveSites: true },
  { caller: admin, search: 'who=all', inactiveSites: false },
  { caller: owner, search: 'who=all&inactiveSites=1', inactiveSites: false },
])('(#524 AT1) adds reports on inactive sites to Reports > All only for an admin who asks: $search', async ({ caller, search, inactiveSites }) => {
  const reads: URLSearchParams[] = [];
  fetchMock.mockImplementation(async (input, init) => {
    const params = new URL(String(input)).searchParams;
    reads.push(params);
    return reply([], init);
  });

  await expect(listReportsPage(caller, new URLSearchParams(search))).resolves.toMatchObject({ total: 0 });
  expect(reads.length).toBeGreaterThan(0);
  for (const params of reads) {
    // Disabled and archived reports and archived sites stay out in every case.
    expect(params.get('is_active')).toBe('eq.true');
    expect(params.get('archived_at')).toBe('is.null');
    expect(params.get('sites_pa.archived_at')).toBe('is.null');
    expect(params.get('sites_pa.or')).toBe(inactiveSites ? null : '(is_active.eq.true,is_active.is.null)');
  }
});

it('(#524 AT1 failure) readReportPage gives a non-admin the default site scope even when a caller passes includeInactiveSite', async () => {
  const reads: URLSearchParams[] = [];
  fetchMock.mockImplementation(async (input, init) => {
    reads.push(new URL(String(input)).searchParams);
    return reply([], init);
  });

  await page(owner, 'who=all', { view: 'v2', includeInactive: true, includeInactiveSite: true });
  expect(reads.length).toBeGreaterThan(0);
  for (const params of reads) {
    expect(params.get('is_active')).toBe('eq.true');
    expect(params.get('sites_pa.or')).toBe('(is_active.eq.true,is_active.is.null)');
  }
});

it.each(['QA', 'Nora Nologin'])('(QA S5-PM-40) a search for %s keeps the site restrictions on the only sites_pa embed', async (q) => {
  const reads: URL[] = [];
  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input));
    reads.push(url);
    return reply(url.pathname.endsWith('/sites_pa') ? [{ id: 7 }, { id: 8 }] : [], init);
  });

  await page(admin, `who=all&q=${encodeURIComponent(q)}`, { view: 'v2' });
  const reports = reads.filter((url) => url.pathname.endsWith('/form_responses'));
  expect(reports.length).toBeGreaterThan(0);
  for (const { searchParams: params } of reports) {
    // A second embed of sites_pa with its own filters takes over the sites_pa.* filters in PostgREST.
    expect(params.get('select')).not.toMatch(/:sites_pa/);
    expect([...params.keys()].filter((key) => key.startsWith('search_site'))).toEqual([]);
    expect(params.get('sites_pa.archived_at')).toBe('is.null');
    expect(params.get('sites_pa.or')).toBe('(is_active.eq.true,is_active.is.null)');
    expect(params.get('or')).toContain('site_id.in.(7,8)');
  }
});
