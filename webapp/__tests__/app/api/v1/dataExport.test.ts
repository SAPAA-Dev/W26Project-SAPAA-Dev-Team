/** @jest-environment node */
import { createHash } from 'node:crypto';

const mockGetUser = jest.fn();
const mockGetUserById = jest.fn();
const mockListSites = jest.fn();

interface Call {
  table: string;
  action: 'select' | 'update';
  payload?: Record<string, unknown>;
  filters: [string, unknown][];
  after?: number;
  limit?: number;
  order?: [string, unknown];
  excluded?: [string, string, string];
  questionLookup?: string;
}
const calls: Call[] = [];
let tableRows: Record<string, unknown>[] = [];
let tokenRow: Record<string, unknown> | null = null;
let tableError: { code: string; message: string } | null = null;
const TOKEN = `sapaa_pat_${'A'.repeat(43)}`;

// A stand-in for the query builder. It filters, orders and limits tableRows the way PostgREST does.
function mockFrom(table: string) {
  const call: Call = { table, action: 'select', filters: [] };
  calls.push(call);
  const result = () => {
    if (table === 'api_tokens') {
      const hash = call.filters.find(([column]) => column === 'token_hash')?.[1];
      return { data: call.action === 'select' && hash === createHash('sha256').update(TOKEN).digest('hex') ? tokenRow : null, error: null };
    }
    // Question Qnn has id nn; the answers dataset leaves out the personal ones.
    if (call.questionLookup) return { data: [{ id: Number(call.questionLookup.replace(/\D/g, '')) }], error: null };
    const excludedIds = call.excluded ? call.excluded[2].replace(/[()]/g, '').split(',').map(Number) : [];
    const rows = tableRows
      .filter((row) => (row.id as number) > (call.after ?? 0))
      .filter((row) => call.filters.every(([column, value]) => row[column] === value))
      .filter((row) => !call.excluded || !excludedIds.includes(row[call.excluded[0]] as number))
      .sort((a, b) => (a.id as number) - (b.id as number))
      .slice(0, call.limit);
    if (tableError) return { data: null, error: tableError };
    return { data: rows, error: null };
  };
  const chain: Record<string, unknown> = {};
  chain.select = () => chain;
  chain.update = (payload: Record<string, unknown>) => ((call.action = 'update'), (call.payload = payload), chain);
  chain.eq = (column: string, value: unknown) => (call.filters.push([column, value]), chain);
  chain.like = (_column: string, pattern: string) => ((call.questionLookup = pattern), chain);
  chain.not = (column: string, operator: string, list: string) => ((call.excluded = [column, operator, list]), chain);
  chain.gt = (_column: string, value: number) => ((call.after = value), chain);
  chain.order = (column: string, options: unknown) => ((call.order = [column, options]), chain);
  chain.limit = (count: number) => ((call.limit = count), chain);
  chain.maybeSingle = () => Promise.resolve(result());
  chain.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(result()).then(resolve, reject);
  return chain;
}

jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: () => mockGetUser() } }),
  createServerSupabase: () => ({ from: mockFrom, auth: { admin: { getUserById: (id: string) => mockGetUserById(id) } } }),
}));
jest.mock('@/lib/api/v1/server/sites', () => ({ listSites: (...args: unknown[]) => mockListSites(...args) }));

import { GET as listSitesRoute } from '@/app/api/v1/sites/route';
import { GET as dataIndexRoute } from '@/app/api/v1/data/route';
import { GET as datasetRoute } from '@/app/api/v1/data/[dataset]/route';
import { toCsv } from '@/lib/api/v1/server/data';
import { TOKEN_REQUESTS_PER_MINUTE } from '@/lib/api/v1/server/auth';
import { clearRateLimits } from '@/lib/rateLimit';

const admin = { id: 'admin-1', email: 'a@x.ca', app_metadata: { role: 'admin', authenticated: true } };
const steward = { id: 'steward-1', email: 's@x.ca', app_metadata: { role: 'steward', authenticated: true } };

const get = (path: string, headers: Record<string, string> = {}) => new Request(`http://localhost${path}`, { headers });
const withToken = { authorization: `Bearer ${TOKEN}` };
const signedInAs = (user: unknown) => mockGetUser.mockResolvedValue({ data: { user }, error: null });
const readDataset = (dataset: string, query = '', headers: Record<string, string> = {}) =>
  datasetRoute(get(`/api/v1/data/${dataset}${query}`, headers), { params: Promise.resolve({ dataset }) });
const dataCalls = () => calls.filter((call) => call.table !== 'api_tokens' && !call.questionLookup);

/** Reads RFC 4180 text back into rows of fields. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quoted && char === '"' && text[index + 1] === '"') {
      field += '"';
      index++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (quoted) {
      field += char;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\r' && text[index + 1] === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      index++;
    } else {
      field += char;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

// Ids skip numbers on purpose: a page must continue after an id, not at an offset.
const makeRows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: (index + 1) * 3, namesite: `site ${index + 1}`, user_id: 'u', email: 'e@x.ca' }));

beforeEach(() => {
  calls.length = 0;
  clearRateLimits();
  mockGetUser.mockReset();
  mockGetUserById.mockReset();
  mockListSites.mockReset();
  tableRows = makeRows(3);
  signedInAs(null);
  mockGetUserById.mockResolvedValue({ data: { user: admin }, error: null });
  tokenRow = {
    id: 5,
    name: 'Visualization group',
    created_by: 'admin-1',
    expires_at: new Date(Date.now() + 86_400_000).toISOString(),
    revoked_at: null,
  };
});

describe('a token reads the site list (6.0.2 AT2)', () => {
  const sites = [{ slug: 'riverlot-56', name: 'Riverlot 56' }];

  it('(6.0.2 AT2) a token on GET /api/v1/sites returns the same list as a signed-in Admin', async () => {
    mockListSites.mockResolvedValue(sites);
    signedInAs(admin);
    const withCookie = await listSitesRoute(get('/api/v1/sites'), undefined);
    signedInAs(null);
    const byToken = await listSitesRoute(get('/api/v1/sites', withToken), undefined);

    expect(byToken.status).toBe(200);
    expect(await byToken.json()).toEqual(await withCookie.json());
    expect(mockListSites).toHaveBeenCalledTimes(2);
    const [tokenCall, cookieCall] = [mockListSites.mock.calls[1], mockListSites.mock.calls[0]];
    expect(tokenCall[0]).toBe(cookieCall[0]); // the same includeInactive choice
    expect(tokenCall[1]).toMatchObject({ isAdmin: true, token: { id: 5, name: 'Visualization group' } });
  });

  it('(6.0.2 AT2) a token gets the same site list as an Admin sees, minus the personal fields (steward)', async () => {
    const steward = { id: 3, name: 'Pat Steward' };
    mockListSites.mockResolvedValue([{ slug: 'riverlot-56', name: 'Riverlot 56', steward, naturalness: 3 }]);
    signedInAs(admin);
    const forAdmin = await (await listSitesRoute(get('/api/v1/sites'), undefined)).json();
    signedInAs(null);
    const forToken = await (await listSitesRoute(get('/api/v1/sites', withToken), undefined)).json();

    expect(forAdmin[0].steward).toEqual(steward);
    expect(forToken).toEqual([{ ...forAdmin[0], steward: null }]);
  });

  it('(6.0.2 AT2) a token response is never cached, and an Admin response is not changed by the token rule', async () => {
    mockListSites.mockResolvedValue(sites);
    const response = await listSitesRoute(get('/api/v1/sites', withToken), undefined);
    expect(response.headers.get('cache-control')).toBe('no-store');
    signedInAs(admin);
    expect((await listSitesRoute(get('/api/v1/sites'), undefined)).headers.get('cache-control')).toBeNull();
  });

  it('(6.0.2 AT2) a request with no token and no session gets 401 and no sites', async () => {
    const response = await listSitesRoute(get('/api/v1/sites'), undefined);
    expect(response.status).toBe(401);
    expect(mockListSites).not.toHaveBeenCalled();
  });

  it('(6.0.2 AT2) a token that no row matches gets 401 and no sites', async () => {
    tokenRow = null;
    const response = await listSitesRoute(get('/api/v1/sites', withToken), undefined);
    expect(response.status).toBe(401);
    expect(mockListSites).not.toHaveBeenCalled();
  });
});

describe('the dataset index (6.0.2 AT2)', () => {
  it('(6.0.2 AT2) a token sees its own name and expiry and the dataset names', async () => {
    const response = await dataIndexRoute(get('/api/v1/data', withToken), undefined);
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.token).toEqual({ name: 'Visualization group', expiresAt: tokenRow?.expires_at });
    expect(body.datasets).toEqual(expect.arrayContaining(['sites', 'inspections', 'answers', 'photos', 'work_orders']));
  });

  it('(6.0.2 AT2) no dataset holds people', async () => {
    signedInAs(admin);
    const body = await (await dataIndexRoute(get('/api/v1/data'), undefined)).json();
    expect(body.token).toBeNull();
    for (const name of ['people', 'site_stewards', 'socials', 'users', 'api_tokens']) expect(body.datasets).not.toContain(name);
  });

  it('(6.0.2 AT2) a Steward gets 403', async () => {
    signedInAs(steward);
    const response = await dataIndexRoute(get('/api/v1/data'), undefined);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Only an Admin can read the data.' });
  });
});

describe('paging a dataset (6.0.2 AT5)', () => {
  it.each([
    ['sites', 'sites_pa'],
    ['counties', 'ab_counties'],
    ['protected_areas', 'protected_areas'],
    ['form_sections', 'form_sections'],
    ['questions', 'questions'],
    ['question_options', 'question_options'],
    ['inspections', 'form_responses'],
    ['answers', 'answers'],
    ['photos', 'attachments'],
    ['homepage_photos', 'homepage_image_uploads'],
    ['gpx_tracks', 'gpx_tracks'],
    ['organizations', 'organizations'],
    ['site_assets', 'site_assets'],
    ['site_conditions', 'site_conditions'],
    ['work_orders', 'work_orders'],
    ['work_order_time_entries', 'work_order_time_entries'],
  ])('(6.0.2 AT5) the %s dataset reads the %s table in id order', async (dataset, table) => {
    signedInAs(admin);
    const response = await readDataset(dataset);
    expect(response.status).toBe(200);
    expect(dataCalls()).toHaveLength(1);
    expect(dataCalls()[0]).toMatchObject({ table, after: 0, limit: 1000, order: ['id', { ascending: true }] });
  });

  it('(6.0.2 AT5) JSON pages return every row once: no row missing, none repeated', async () => {
    tableRows = makeRows(2500);
    const seen: number[] = [];
    let after: number | null = 0;
    let pages = 0;
    while (after !== null) {
      const response = await readDataset('sites', `?after=${after}`, withToken);
      const page: { dataset: string; rows: { id: number }[]; nextAfter: number | null } = await response.json();
      expect(page.dataset).toBe('sites');
      seen.push(...page.rows.map((row) => row.id));
      after = page.nextAfter;
      pages++;
    }
    expect(pages).toBe(3);
    expect(seen).toEqual(tableRows.map((row) => row.id));
    expect(new Set(seen).size).toBe(2500);
  });

  it('(6.0.2 AT5) CSV pages return every row once, and the header repeats on each page', async () => {
    tableRows = makeRows(25);
    const seen: string[] = [];
    let after: string | null = '0';
    while (after !== null) {
      const response = await readDataset('sites', `?format=csv&limit=10&after=${after}`, withToken);
      expect(response.headers.get('content-type')).toBe('text/csv; charset=utf-8');
      const [header, ...rows] = parseCsv(await response.text());
      expect(header).toEqual(['id', 'namesite']);
      seen.push(...rows.map((row) => row[0]));
      after = response.headers.get('x-next-after');
    }
    expect(seen).toEqual(tableRows.map((row) => String(row.id)));
  });

  it('(6.0.2 AT5) a last page that is exactly full ends with one empty page, not a missing or repeated row', async () => {
    tableRows = makeRows(20);
    signedInAs(admin);
    const one = await (await readDataset('sites', '?limit=10')).json();
    const two = await (await readDataset('sites', `?limit=10&after=${one.nextAfter}`)).json();
    const three = await (await readDataset('sites', `?limit=10&after=${two.nextAfter}`)).json();
    expect(one.rows).toHaveLength(10);
    expect(two.rows).toHaveLength(10);
    expect(two.nextAfter).toBe(60);
    expect(three).toEqual({ dataset: 'sites', rows: [], nextAfter: null });
  });

  it('(6.0.2 AT5) a short page has no next page: nextAfter is null and X-Next-After is absent', async () => {
    signedInAs(admin);
    expect((await (await readDataset('sites', '?limit=10')).json()).nextAfter).toBeNull();
    expect((await readDataset('sites', '?limit=10&format=csv')).headers.has('x-next-after')).toBe(false);
  });

  it('(6.0.2 AT5) an empty CSV page is an empty body', async () => {
    signedInAs(admin);
    tableRows = [];
    const response = await readDataset('sites', '?format=csv');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
  });

  it('(6.0.2 AT5) drops the people columns from every row, in JSON and in CSV', async () => {
    signedInAs(admin);
    const person = { user_id: 1, created_by: 1, reviewed_by: 1, email: 1, phone: 1, photographer: 1, identifier: 1, storage_key: 'u/1.jpg' };
    tableRows = [{ id: 1, inspection_no: 'kept', ...person }];
    const json = await (await readDataset('inspections')).json();
    expect(json.rows).toEqual([{ id: 1, inspection_no: 'kept' }]);
    expect(parseCsv(await (await readDataset('inspections', '?format=csv')).text())).toEqual([['id', 'inspection_no'], ['1', 'kept']]);
  });

  it('(6.0.2 AT5) returns only the listed columns, so a storage path or a column added later stays out', async () => {
    signedInAs(admin);
    tableRows = [{ id: 1, caption: 'river', storage_key: 'user-1/photo.jpg', photographer: 'Pat', identifier: 'Pat', new_column: 'x' }];
    expect((await (await readDataset('photos')).json()).rows).toEqual([{ id: 1, caption: 'river' }]);
  });

  it.each([
    ['photos', 'filename'],
    ['homepage_photos', 'filename'],
    ['gpx_tracks', 'original_file_name'],
  ])('(6.0.2 AT5) %s leaves out the file name, which can hold a name, in JSON and in CSV', async (dataset, column) => {
    signedInAs(admin);
    tableRows = [{ id: 1, site_id: 7, [column]: 'Site-2026-11-01-PatSmith-PatSmith-1234.jpg' }];
    expect((await (await readDataset(dataset)).json()).rows).toEqual([{ id: 1, site_id: 7 }]);
    const csv = await (await readDataset(dataset, '?format=csv')).text();
    expect(parseCsv(csv)).toEqual([['id', 'site_id'], ['1', '7']]);
    expect(csv).not.toContain('PatSmith');
  });

  it('(6.0.2 AT5) every dataset in the index has a column list', async () => {
    signedInAs(admin);
    const { datasets } = await (await dataIndexRoute(get('/api/v1/data'), undefined)).json();
    for (const dataset of datasets) {
      tableRows = [{ id: 1, user_id: 'u', is_hidden: false }]; // is_hidden: the answers dataset reads visible answers only
      expect((await (await readDataset(dataset)).json()).rows).toEqual([{ id: 1 }]);
    }
  });

  it('(6.0.2 AT5) the answers dataset asks for visible answers only, so a hidden answer is never returned', async () => {
    tableRows = [
      { id: 1, obs_value: 'shown', is_hidden: false },
      { id: 2, obs_value: 'secret', is_hidden: true },
      { id: 3, obs_value: 'shown too', is_hidden: false },
    ];
    const page = await (await readDataset('answers', '', withToken)).json();
    expect(dataCalls()[0].filters).toContainEqual(['is_hidden', false]);
    expect(page.rows.map((row: { id: number }) => row.id)).toEqual([1, 3]);
    expect(JSON.stringify(page)).not.toContain('secret');
  });

  it('(6.0.2 AT5) the answers dataset leaves out names, emails, phone numbers and non-public details, and keeps the others', async () => {
    tableRows = [
      { id: 1, question_id: 13, obs_value: null, obs_comm: 'Pat Steward', is_hidden: false },
      { id: 2, question_id: 8, obs_value: 'open', obs_comm: null, is_hidden: false },
      { id: 3, question_id: 11, obs_value: 'pat@example.com', obs_comm: null, is_hidden: false },
      { id: 4, question_id: 14, obs_value: '780-555-0100', obs_comm: null, is_hidden: false },
      { id: 5, question_id: 12, obs_value: 'Pat', obs_comm: null, is_hidden: false },
      { id: 6, question_id: 2, obs_value: 'Call Sam', obs_comm: null, is_hidden: false },
      { id: 7, question_id: 83, obs_value: 'gate code 1234', obs_comm: null, is_hidden: false },
    ];
    const page = await (await readDataset('answers', '', withToken)).json();
    expect(dataCalls().find((call) => call.table === 'answers')?.excluded).toEqual(['question_id', 'in', '(2,11,12,13,14,83)']);
    expect(page.rows.map((row: { id: number }) => row.id)).toEqual([2]);
    for (const text of ['Pat', 'pat@example.com', '780-555-0100', 'Call Sam', 'gate code']) expect(JSON.stringify(page)).not.toContain(text);
  });

  it('(6.0.2 AT5) the other datasets add no is_hidden filter', async () => {
    signedInAs(admin);
    await readDataset('inspections');
    expect(dataCalls()[0].filters).toEqual([]);
  });

  it('(6.0.2 AT5) CSV text that starts with = + - @ tab or CR gets a leading quote; numbers are left alone', () => {
    const rows = parseCsv(toCsv([{ id: 1, a: '=SUM(A1)', b: '+1', c: '-5', d: '@cmd', e: '\tx', f: '\rx', g: -5, h: 'a=b', i: '' }]));
    expect(rows[1]).toEqual(['1', "'=SUM(A1)", "'+1", "'-5", "'@cmd", "'\tx", "'\rx", '-5', 'a=b', '']);
    expect(toCsv([{ a: '=1,2' }])).toBe('a\r\n"\'=1,2"\r\n');
  });

  it('(6.0.2 AT5) JSON rows keep the text exactly: only CSV is escaped', async () => {
    signedInAs(admin);
    tableRows = [{ id: 1, namesite: '=SUM(A1)' }];
    expect((await (await readDataset('sites')).json()).rows).toEqual([{ id: 1, namesite: '=SUM(A1)' }]);
    expect(parseCsv(await (await readDataset('sites', '?format=csv')).text())[1]).toEqual(['1', "'=SUM(A1)"]);
  });

  it('(6.0.2 AT5) writes CSV as RFC 4180: quotes, doubled quotes, line breaks, JSON text and empty nulls', () => {
    const text = toCsv([{ id: 1, a: 'x,y', b: 'say "hi"', c: 'two\nlines', d: { k: [1] }, e: null, f: true, g: 'plain' }]);
    expect(text).toBe('id,a,b,c,d,e,f,g\r\n1,"x,y","say ""hi""","two\nlines","{""k"":[1]}",,true,plain\r\n');
    expect(parseCsv(text)[1]).toEqual(['1', 'x,y', 'say "hi"', 'two\nlines', '{"k":[1]}', '', 'true', 'plain']);
    expect(toCsv([])).toBe('');
  });

  it.each([
    ['people'],
    ['site_stewards'],
    ['socials'],
    ['sites_pa'],
    ['api_tokens'],
    ['constructor'],
    ['__proto__'],
    ['toString'],
  ])('(6.0.2 AT5) refuses the dataset %s with 404 and reads no table', async (dataset) => {
    signedInAs(admin);
    const response = await readDataset(dataset);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Unknown dataset.' });
    expect(dataCalls()).toHaveLength(0);
  });

  it.each(['PGRST205', '42P01'])('(6.0.2 AT5) answers 404 for a listed dataset whose table this database lacks (%s)', async (code) => {
    signedInAs(admin);
    tableError = { code, message: "Could not find the table 'public.work_orders' in the schema cache" };
    const response = await readDataset('work_orders');
    tableError = null;
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'This dataset is not available on this server yet.' });
  });

  it('(6.0.2 AT5) still answers 500 for any other database error', async () => {
    signedInAs(admin);
    tableError = { code: '57014', message: 'canceling statement due to statement timeout' };
    const response = await readDataset('sites');
    tableError = null;
    expect(response.status).toBe(500);
  });

  it.each([
    '?after=-1',
    '?after=abc',
    '?after=',
    '?after=1.5',
    '?after=99999999999999999999',
    '?limit=0',
    '?limit=1001',
    '?limit=1.5',
    '?limit=ten',
    '?limit=',
    '?format=xml',
    '?format=CSV',
  ])('(6.0.2 AT5) refuses the query %s with 400 and reads no table', async (query) => {
    signedInAs(admin);
    const response = await readDataset('sites', query);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Check the after, limit and format values.' });
    expect(dataCalls()).toHaveLength(0);
  });

  it('(6.0.2 AT5) a Steward gets 403 and no rows, a stranger gets 401', async () => {
    signedInAs(steward);
    expect((await readDataset('sites')).status).toBe(403);
    signedInAs(null);
    expect((await readDataset('sites')).status).toBe(401);
    expect(dataCalls()).toHaveLength(0);
  });

  it('(6.0.2 AT5) a token over the per-minute limit gets 429 before any database read', async () => {
    for (let index = 0; index < TOKEN_REQUESTS_PER_MINUTE; index++) await readDataset('sites', '', withToken);
    calls.length = 0;
    const response = await readDataset('sites', '', withToken);
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: 'Too many requests. Wait a minute and try again.' });
    expect(calls).toHaveLength(0);
  });

  it('(6.0.2 AT5) made-up tokens from one address are limited too, before any database read', async () => {
    const madeUp = (index: number) => ({ authorization: `Bearer sapaa_pat_${String(index).padStart(43, 'x')}` });
    for (let index = 0; index < TOKEN_REQUESTS_PER_MINUTE; index++) await readDataset('sites', '', madeUp(index));
    calls.length = 0;
    expect((await readDataset('sites', '', madeUp(-1))).status).toBe(429);
    expect(calls).toHaveLength(0);
  });

  it('(6.0.2 AT5) a revoked token gets 401 and no rows', async () => {
    tokenRow = { ...tokenRow, revoked_at: '2026-11-01T00:00:00Z' };
    const response = await readDataset('sites', '', withToken);
    expect(response.status).toBe(401);
    expect(dataCalls()).toHaveLength(0);
  });
});
