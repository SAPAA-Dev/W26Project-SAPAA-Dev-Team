/** @jest-environment node */
import { createHash } from 'node:crypto';

const mockGetUser = jest.fn();
const mockGetUserById = jest.fn();
const mockHandle = jest.fn();

interface Call {
  table: string;
  action: 'select' | 'insert' | 'update';
  payload?: Record<string, unknown>;
  filters: [string, unknown][];
  orders: [string, unknown][];
}
const calls: Call[] = [];

// One chainable stand-in for the query builder: awaiting it (or single/maybeSingle) gives mockHandle(call).
function mockFrom(table: string) {
  const call: Call = { table, action: 'select', filters: [], orders: [] };
  calls.push(call);
  const chain: Record<string, unknown> = {};
  chain.select = () => chain;
  chain.insert = (payload: Record<string, unknown>) => ((call.action = 'insert'), (call.payload = payload), chain);
  chain.update = (payload: Record<string, unknown>) => ((call.action = 'update'), (call.payload = payload), chain);
  for (const method of ['eq', 'is']) chain[method] = (column: string, value: unknown) => (call.filters.push([column, value]), chain);
  chain.order = (column: string, options: unknown) => (call.orders.push([column, options]), chain);
  chain.single = chain.maybeSingle = () => Promise.resolve(mockHandle(call));
  chain.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) =>
    Promise.resolve(mockHandle(call)).then(resolve, reject);
  return chain;
}

jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: () => mockGetUser() } }),
  createServerSupabase: () => ({ from: mockFrom, auth: { admin: { getUserById: (id: string) => mockGetUserById(id) } } }),
}));

import { route } from '@/lib/api/v1/server/auth';
import { canReadHidden, visibleAnswers } from '@/lib/api/v1/server/visibility';
import { GET as listTokens, POST as createToken } from '@/app/api/v1/admin/tokens/route';
import { DELETE as revokeToken } from '@/app/api/v1/admin/tokens/[id]/route';

const TOKEN = `sapaa_pat_${'A'.repeat(43)}`;
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
const HOUR = 3_600_000;

const admin = { id: 'admin-1', email: 'a@x.ca', app_metadata: { role: 'admin', authenticated: true } };
const otherAdmin = { id: 'admin-2', email: 'b@x.ca', app_metadata: { role: 'admin', authenticated: true } };
const steward = { id: 'steward-1', email: 's@x.ca', app_metadata: { role: 'steward', authenticated: true } };

// What the tokens table holds for TOKEN, and for the rows the list and revoke routes read.
let tokenRow: Record<string, unknown> | null;
let listRows: Record<string, unknown>[];
let revokeRow: Record<string, unknown> | null;

const storedRow = (over: Record<string, unknown> = {}) => ({
  id: 5,
  name: 'Visualization group',
  created_by: 'admin-1',
  created_at: '2026-11-07T20:00:00Z',
  expires_at: new Date(Date.now() + 24 * HOUR).toISOString(),
  last_used_at: null,
  revoked_at: null,
  ...over,
});

const request = (method: string, path: string, init: { headers?: Record<string, string>; body?: unknown } = {}) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: init.headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
const bearer = (token = TOKEN) => ({ authorization: `Bearer ${token}` });
const idParams = (id: string) => ({ params: Promise.resolve({ id }) });
const signedInAs = (user: unknown) => mockGetUser.mockResolvedValue({ data: { user }, error: null });
const writes = () => calls.filter((call) => call.action !== 'select');

// Only Date is faked, so streams and promises keep working.
const noFake = ['nextTick', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'queueMicrotask', 'hrtime', 'performance'] as const;
const freezeClock = (iso: string) => jest.useFakeTimers({ now: new Date(iso), doNotFake: [...noFake] });

beforeEach(() => {
  calls.length = 0;
  mockGetUser.mockReset();
  mockGetUserById.mockReset();
  mockHandle.mockReset();
  tokenRow = storedRow();
  listRows = [];
  revokeRow = null;
  signedInAs(null);
  mockGetUserById.mockResolvedValue({ data: { user: admin }, error: null });
  mockHandle.mockImplementation((call: Call) => {
    const filter = (column: string) => call.filters.find(([name]) => name === column)?.[1];
    const matches = (row: Record<string, unknown>) => call.filters.every(([column, value]) => row[column] === value);
    if (call.action === 'insert') return { data: storedRow({ ...call.payload, id: 9 }), error: null };
    if (call.action === 'update') return { data: null, error: null };
    if (filter('token_hash')) return { data: filter('token_hash') === sha256(TOKEN) ? tokenRow : null, error: null };
    if (filter('id') !== undefined) return { data: revokeRow && matches(revokeRow) ? revokeRow : null, error: null };
    return { data: listRows.filter(matches), error: null };
  });
});

afterEach(() => jest.useRealTimers());

describe('create a token (6.0.2 AT1)', () => {
  beforeEach(() => freezeClock('2026-11-07T20:00:00Z'));

  it('(6.0.2 AT1) an Admin creates a token that is shown once and only its hash is stored', async () => {
    signedInAs(admin);
    const response = await createToken(request('POST', '/api/v1/admin/tokens', { body: { name: '  Visualization group ', expiresAt: '2026-12-31' } }), undefined);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.token).toMatch(/^sapaa_pat_[A-Za-z0-9_-]{43}$/);
    expect(body.apiToken).toMatchObject({ id: 9, name: 'Visualization group', lastUsedAt: null, revokedAt: null });
    expect(JSON.stringify(body.apiToken)).not.toContain(body.token);

    const [insert] = writes();
    expect(insert.payload).toMatchObject({ name: 'Visualization group', token_hash: sha256(body.token), created_by: 'admin-1' });
    expect(JSON.stringify(insert.payload)).not.toContain(body.token);
  });

  it('(6.0.2 AT1) the response that carries the plaintext token is never cached', async () => {
    signedInAs(admin);
    const response = await createToken(request('POST', '/api/v1/admin/tokens', { body: { name: 'a', expiresAt: '2026-12-31' } }), undefined);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('(6.0.2 AT1) a refused create (400) stores nothing and carries no token to cache', async () => {
    signedInAs(admin);
    const response = await createToken(request('POST', '/api/v1/admin/tokens', { body: { name: '', expiresAt: '2026-12-31' } }), undefined);
    expect(response.status).toBe(400);
    expect(JSON.stringify(await response.json())).not.toContain('sapaa_pat_');
  });

  it('(6.0.2 AT1) the token works until the end of the chosen day in Edmonton, winter and summer', async () => {
    signedInAs(admin);
    const winter = await (await createToken(request('POST', '/api/v1/admin/tokens', { body: { name: 'w', expiresAt: '2026-12-31' } }), undefined)).json();
    const summer = await (await createToken(request('POST', '/api/v1/admin/tokens', { body: { name: 's', expiresAt: '2027-06-30' } }), undefined)).json();
    // Read back through the time zone database, not a fixed UTC offset: runners can carry different tzdata for Alberta.
    const edmonton = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Edmonton',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const local = (instant: string, plusMs = 0) => edmonton.format(new Date(Date.parse(instant) + plusMs));
    expect(local(winter.apiToken.expiresAt)).toBe('2026-12-31, 23:59:59');
    expect(local(winter.apiToken.expiresAt, 1)).toBe('2027-01-01, 00:00:00');
    expect(local(summer.apiToken.expiresAt)).toBe('2027-06-30, 23:59:59');
    expect(local(summer.apiToken.expiresAt, 1)).toBe('2027-07-01, 00:00:00');
  });

  it('(6.0.2 AT1) two tokens are never the same', async () => {
    signedInAs(admin);
    const make = async () => (await (await createToken(request('POST', '/api/v1/admin/tokens', { body: { name: 'a', expiresAt: '2026-12-31' } }), undefined)).json()).token;
    expect(await make()).not.toBe(await make());
  });

  it.each([
    ['an empty name', { name: '   ', expiresAt: '2026-12-31' }, 'Give the token a name.'],
    ['a name of 101 characters', { name: 'x'.repeat(101), expiresAt: '2026-12-31' }, 'Give the token a name.'],
    ['a name that is not text', { name: 7, expiresAt: '2026-12-31' }, 'Give the token a name.'],
    ['no expiry date', { name: 'a' }, 'Pick an expiry date within the next year.'],
    ['today as the expiry date', { name: 'a', expiresAt: '2026-11-07' }, 'Pick an expiry date within the next year.'],
    ['a date in the past', { name: 'a', expiresAt: '2026-01-01' }, 'Pick an expiry date within the next year.'],
    ['a date 367 days ahead', { name: 'a', expiresAt: '2027-11-09' }, 'Pick an expiry date within the next year.'],
    ['a date that does not exist', { name: 'a', expiresAt: '2026-12-32' }, 'Pick an expiry date within the next year.'],
    ['a date with a time', { name: 'a', expiresAt: '2026-12-31T10:00:00Z' }, 'Pick an expiry date within the next year.'],
  ])('(6.0.2 AT1) refuses %s with 400 and stores nothing', async (_name, body, message) => {
    signedInAs(admin);
    const response = await createToken(request('POST', '/api/v1/admin/tokens', { body }), undefined);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: message });
    expect(writes()).toHaveLength(0);
  });

  it('(6.0.2 AT1) accepts 366 days ahead and tomorrow, and counts today in Edmonton, not in UTC', async () => {
    signedInAs(admin);
    const ok = async (expiresAt: string) =>
      (await createToken(request('POST', '/api/v1/admin/tokens', { body: { name: 'a', expiresAt } }), undefined)).status;
    expect(await ok('2027-11-08')).toBe(200);
    expect(await ok('2026-11-08')).toBe(200);

    freezeClock('2026-11-08T05:00:00Z'); // 22:00 on 7 Nov in Edmonton, already 8 Nov in UTC
    expect(await ok('2026-11-08')).toBe(200);
    freezeClock('2026-11-08T08:00:00Z'); // 01:00 on 8 Nov in Edmonton
    expect(await ok('2026-11-08')).toBe(400);
  });

  it('(6.0.2 AT1) refuses a body that is not JSON with 400', async () => {
    signedInAs(admin);
    const response = await createToken(new Request('http://localhost/api/v1/admin/tokens', { method: 'POST', body: 'nope' }), undefined);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'The body must be JSON.' });
  });
});

describe('a token is read-only (6.0.2 AT3)', () => {
  const handler = jest.fn(async () => ({ ok: true }));
  const guarded = route(handler);
  beforeEach(() => handler.mockClear());

  it.each(['POST', 'PATCH', 'PUT', 'DELETE'])('(6.0.2 AT3) refuses a token on %s with 403 and runs no handler', async (method) => {
    const response = await guarded(request(method, '/api/v1/sites', { headers: bearer(), body: method === 'DELETE' ? undefined : {} }), undefined);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'A token can only read data.' });
    expect(handler).not.toHaveBeenCalled();
    expect(writes()).toHaveLength(0);
  });

  it('(6.0.2 AT3) a token creating a token is refused and nothing is stored', async () => {
    const response = await createToken(request('POST', '/api/v1/admin/tokens', { headers: bearer(), body: { name: 'a', expiresAt: '2026-12-31' } }), undefined);
    expect(response.status).toBe(403);
    expect(calls.filter((call) => call.action === 'insert')).toHaveLength(0);
  });

  it('(6.0.2 AT3) a token revoking a token is refused and nothing is revoked', async () => {
    revokeRow = { id: 5, created_by: 'admin-1', revoked_at: null };
    const response = await revokeToken(request('DELETE', '/api/v1/admin/tokens/5', { headers: bearer() }), idParams('5'));
    expect(response.status).toBe(403);
    expect(calls.filter((call) => call.payload && 'revoked_at' in call.payload)).toHaveLength(0);
  });

  it('(6.0.2 AT3) a token reads with GET, and a signed-in Admin still writes with POST', async () => {
    const read = await guarded(request('GET', '/api/v1/sites', { headers: bearer() }), undefined);
    expect(read.status).toBe(200);
    expect(handler).toHaveBeenCalledTimes(1);

    signedInAs(admin);
    const write = await guarded(request('POST', '/api/v1/sites', { body: {} }), undefined);
    expect(write.status).toBe(200);
    expect(handler).toHaveBeenCalledTimes(2);
  });
});

describe('route rules for a token (6.0.2 AT3)', () => {
  const handler = jest.fn(async () => ({ ok: true }));
  const guarded = route(handler);
  beforeEach(() => handler.mockClear());

  it.each(['/api/v1/me', '/api/v1/me/history', '/api/v1/me/', '/api/v1/%6De', '/api/v1/%4De/history'])(
    '(6.0.2 AT3) refuses a token on the account page %s',
    async (path) => {
      const response = await guarded(request('GET', path, { headers: bearer() }), undefined);
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ error: 'A token cannot read account pages.' });
      expect(handler).not.toHaveBeenCalled();
    }
  );

  it.each(['/api/v1/admin/tokens', '/api/v1/admin/tokens/5', '/api/v1/admin/tokens/', '/api/v1/admin/%74okens'])(
    '(6.0.2 AT3) refuses a token on the token route %s',
    async (path) => {
      const response = await guarded(request('GET', path, { headers: bearer() }), undefined);
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ error: 'Only a signed-in Admin can manage tokens.' });
      expect(handler).not.toHaveBeenCalled();
    }
  );

  it.each([
    '/api/v1/data',
    '/api/v1/data/sites',
    '/api/v1/sites',
    '/api/v1/sites/',
    '/api/v1/sites/riverlot-56',
    '/api/v1/sites/me',
    '/api/v1/sites/riverlot-56/reports',
    '/api/v1/sites/Pine%2FCreek',
    '/api/v1/sites/Pine%2FCreek/reports',
    '/api/v1/reports',
    '/api/v1/reports/12',
    '/api/v1/form',
    '/api/v1/map/boundaries',
    '/api/v1/map/boundaries/',
  ])('(6.0.2 AT3) lets a token read the allowed route %s', async (path) => {
    expect((await guarded(request('GET', path, { headers: bearer() }), undefined)).status).toBe(200);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it.each([
    '/api/v1/admin/inbox',
    '/api/v1/photos',
    '/api/v1/org/conditions',
    '/api/v1/reports/1/answers',
    '/api/v1/reports/abc',
    '/api/v1/sites/riverlot-56/photos',
    '/api/v1/sites/riverlot-56/tracks',
    '/api/v1/map/boundaries/color',
    '/api/v1/work-orders',
    '/api/v1/mexico',
    '/api/v1/admin/tokensfoo',
    '/api/v1/unknown',
  ])('(6.0.2 AT3) refuses a token on the other route %s with 403', async (path) => {
    const response = await guarded(request('GET', path, { headers: bearer() }), undefined);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'A token cannot read this route.' });
    expect(handler).not.toHaveBeenCalled();
    expect(writes()).toHaveLength(0);
  });

  it('(6.0.2 AT3) a doubled slash cannot hide an account page from the check', async () => {
    const response = await guarded(request('GET', '/api/v1//me', { headers: bearer() }), undefined);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'A token cannot read account pages.' });
    expect((await guarded(request('GET', '/api/v1//admin//inbox', { headers: bearer() }), undefined)).status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
  });

  it('(6.0.2 AT3) a signed-in Admin still reads the routes a token cannot', async () => {
    signedInAs(admin);
    expect((await guarded(request('GET', '/api/v1/admin/inbox'), undefined)).status).toBe(200);
  });

  it('(6.0.2 AT3) a signed-in Admin still reads /me', async () => {
    signedInAs(admin);
    expect((await guarded(request('GET', '/api/v1/me'), undefined)).status).toBe(200);
  });

  it('(6.0.2 AT3) sends a Response from a handler as it is, for the CSV export', async () => {
    const csv = route(async () => new Response('a,b\r\n', { headers: { 'Content-Type': 'text/csv; charset=utf-8' } }));
    signedInAs(admin);
    const response = await csv(request('GET', '/api/v1/data/sites'), undefined);
    expect(response.headers.get('content-type')).toBe('text/csv; charset=utf-8');
    expect(await response.text()).toBe('a,b\r\n');
  });
});

describe('refused tokens (6.0.2 AT4)', () => {
  const handler = jest.fn(async () => ({ ok: true }));
  const guarded = route(handler);
  const refused = { error: 'The token is expired or revoked.' };
  beforeEach(() => handler.mockClear());

  it('(6.0.2 AT4) accepts a token that is not revoked and not expired', async () => {
    expect((await guarded(request('GET', '/api/v1/sites', { headers: bearer() }), undefined)).status).toBe(200);
  });

  it.each([
    ['revoked', { revoked_at: '2026-11-01T00:00:00Z' }],
    ['expired but not revoked', { expires_at: new Date(Date.now() - 1000).toISOString() }],
    ['expired this very moment', { expires_at: new Date(Date.now()).toISOString() }],
  ])('(6.0.2 AT4) refuses a %s token with 401', async (_name, over) => {
    tokenRow = storedRow(over);
    const response = await guarded(request('GET', '/api/v1/sites', { headers: bearer() }), undefined);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual(refused);
    expect(handler).not.toHaveBeenCalled();
    expect(writes()).toHaveLength(0);
  });

  it('(6.0.2 AT4) refuses a revoked token with 401 on a write method too, not 403', async () => {
    tokenRow = storedRow({ revoked_at: '2026-11-01T00:00:00Z' });
    const response = await guarded(request('POST', '/api/v1/sites', { headers: bearer(), body: {} }), undefined);
    expect(response.status).toBe(401);
  });

  it.each([
    ['an unknown token', `Bearer sapaa_pat_${'B'.repeat(43)}`],
    ['a bearer that is not a SAPAA token', 'Bearer eyJhbGciOiJIUzI1NiJ9.x.y'],
    ['an empty bearer', 'Bearer '],
    ['another scheme', `Basic ${TOKEN}`],
  ])('(6.0.2 AT4) refuses %s with 401', async (_name, authorization) => {
    const response = await guarded(request('GET', '/api/v1/sites', { headers: { authorization } }), undefined);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual(refused);
  });

  it('(6.0.2 AT4) looks the token up by its hash, never by the token', async () => {
    await guarded(request('GET', '/api/v1/sites', { headers: bearer() }), undefined);
    expect(calls[0].filters).toEqual([['token_hash', sha256(TOKEN)]]);
  });

  it('(6.0.2 AT4) judges a request with a token by the token alone, even with an Admin cookie', async () => {
    signedInAs(admin);
    tokenRow = storedRow({ revoked_at: '2026-11-01T00:00:00Z' });
    const response = await guarded(request('GET', '/api/v1/sites', { headers: bearer() }), undefined);
    expect(response.status).toBe(401);
    expect(mockGetUser).not.toHaveBeenCalled();
  });

  it('(6.0.2 AT4) refuses a token whose creator is no longer an approved Admin', async () => {
    mockGetUserById.mockResolvedValue({ data: { user: steward }, error: null });
    expect((await guarded(request('GET', '/api/v1/sites', { headers: bearer() }), undefined)).status).toBe(401);
    mockGetUserById.mockResolvedValue({ data: { user: null }, error: { message: 'User not found', status: 404 } });
    expect((await guarded(request('GET', '/api/v1/sites', { headers: bearer() }), undefined)).status).toBe(401);
    expect(handler).not.toHaveBeenCalled();
  });

  it('(6.0.2 AT4) an Auth outage while checking the creator is a 500, not 401, and leaves no last-used time', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockGetUserById.mockResolvedValue({ data: { user: null }, error: { message: 'upstream down', status: 503 } });
    const response = await guarded(request('GET', '/api/v1/sites', { headers: bearer() }), undefined);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Something went wrong.' });
    expect(handler).not.toHaveBeenCalled();
    expect(writes()).toHaveLength(0);
  });

  it('(6.0.2 AT4) still asks a request with no token to sign in', async () => {
    const response = await guarded(request('GET', '/api/v1/sites'), undefined);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Sign in required.' });
  });
});

describe('what a token receives (6.0.2 AT2)', () => {
  const person = { id: 3, name: 'Pat Steward' };
  const report = {
    id: 12,
    siteSlug: 'riverlot-56',
    submittedBy: person,
    stewardName: 'Pat Steward',
    naturalness: { score: 3, label: 'Good' },
    answers: [{ question: 'Q1', value: 'yes', reporterPhone: '780-555-0100', photographer: 'Pat' }],
    nested: [{ email: 'pat@x.ca', phone: '780', kept: 'x' }],
  };

  it('(6.0.2 AT2) a token gets the same report an Admin gets, minus the personal fields, and no-store', async () => {
    const guarded = route(async () => report);
    const byToken = await guarded(request('GET', '/api/v1/reports/12', { headers: bearer() }), undefined);
    signedInAs(admin);
    const byAdmin = await guarded(request('GET', '/api/v1/reports/12'), undefined);

    expect(await byAdmin.json()).toEqual(report);
    expect(byToken.headers.get('cache-control')).toBe('no-store');
    expect(await byToken.json()).toEqual({
      ...report,
      submittedBy: null,
      stewardName: null,
      answers: [{ question: 'Q1', value: 'yes', reporterPhone: null, photographer: null }],
      nested: [{ email: null, phone: null, kept: 'x' }],
    });
  });

  it('(6.0.2 AT2) a token gets the site list without the steward, and an Admin still gets the steward', async () => {
    const sites = [{ slug: 'riverlot-56', steward: person, reporterName: 'x', score: 3 }];
    const guarded = route(async () => sites);
    const byToken = await (await guarded(request('GET', '/api/v1/sites', { headers: bearer() }), undefined)).json();
    signedInAs(admin);
    const byAdmin = await (await guarded(request('GET', '/api/v1/sites'), undefined)).json();
    expect(byToken).toEqual([{ slug: 'riverlot-56', steward: null, reporterName: null, score: 3 }]);
    expect(byAdmin).toEqual(sites);
  });

  it('(6.0.2 AT2) a refused token gets no data, and its error is not cached either', async () => {
    tokenRow = storedRow({ revoked_at: '2026-11-01T00:00:00Z' });
    const response = await route(async () => report)(request('GET', '/api/v1/reports/12', { headers: bearer() }), undefined);
    expect(response.status).toBe(401);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(JSON.stringify(await response.json())).not.toContain('Pat Steward');
  });

  it('(6.0.2 AT2) a signed-in Admin gets no no-store header from the token rule', async () => {
    signedInAs(admin);
    const response = await route(async () => report)(request('GET', '/api/v1/reports/12'), undefined);
    expect(response.headers.get('cache-control')).toBeNull();
  });

  const hiddenAnswer = { id: 1, is_hidden: true };
  const shownAnswer = { id: 2, is_hidden: false };
  const asToken = { userId: 'admin-1', email: null, isAdmin: true, token: { id: 5, name: 'n', expiresAt: 'x' } };
  const asAdmin = { userId: 'admin-1', email: null, isAdmin: true };
  const asOwner = { userId: 'steward-1', email: null, isAdmin: false };

  it('(6.0.2 AT2) a token never reads a hidden answer, even one filed by the token creator', () => {
    expect(canReadHidden(asToken, 'admin-1')).toBe(false);
    expect(canReadHidden(asToken, 'steward-1')).toBe(false);
    expect(visibleAnswers([hiddenAnswer, shownAnswer], asToken, 'admin-1')).toEqual([shownAnswer]);
  });

  it('(6.0.2 AT2) an Admin and the report owner still read a hidden answer, another Steward does not', () => {
    expect(canReadHidden(asAdmin, 'steward-1')).toBe(true);
    expect(canReadHidden(asOwner, 'steward-1')).toBe(true);
    expect(canReadHidden({ ...asOwner, userId: 'steward-2' }, 'steward-1')).toBe(false);
    expect(canReadHidden(undefined, 'steward-1')).toBe(false);
    expect(visibleAnswers([hiddenAnswer, shownAnswer], asAdmin, 'steward-1')).toEqual([hiddenAnswer, shownAnswer]);
  });
});

describe('list, last use and revoke (6.0.2 AT6)', () => {
  it('(6.0.2 AT6) the list shows name, expiry and last-used time, newest first, and never the hash', async () => {
    signedInAs(admin);
    listRows = [
      storedRow({ id: 2, name: 'New', last_used_at: '2026-11-06T10:00:00Z', token_hash: 'secret' }),
      storedRow({ id: 1, name: 'Old', revoked_at: '2026-11-02T00:00:00Z' }),
    ];
    const response = await listTokens(request('GET', '/api/v1/admin/tokens'), undefined);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body[0]).toEqual({
      id: 2,
      name: 'New',
      createdAt: '2026-11-07T20:00:00Z',
      expiresAt: listRows[0].expires_at,
      lastUsedAt: '2026-11-06T10:00:00Z',
      revokedAt: null,
    });
    expect(body[1]).toMatchObject({ id: 1, revokedAt: '2026-11-02T00:00:00Z' });
    expect(JSON.stringify(body)).not.toContain('secret');
    expect(calls[0].orders[0]).toEqual(['created_at', { ascending: false }]);
  });

  it('(6.0.2 AT6) a database error on the list is a 500 that does not show the cause', async () => {
    signedInAs(admin);
    mockHandle.mockReturnValue({ data: null, error: { message: 'relation api_tokens does not exist' } });
    const response = await listTokens(request('GET', '/api/v1/admin/tokens'), undefined);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Something went wrong.' });
  });

  it('(6.0.2 AT6) each use of a token sets its last-used time', async () => {
    freezeClock('2026-11-07T20:00:00Z');
    tokenRow = storedRow({ expires_at: '2026-12-01T00:00:00Z' });
    await route(async () => ({}))(request('GET', '/api/v1/sites', { headers: bearer() }), undefined);
    const [update] = writes();
    expect(update).toMatchObject({ table: 'api_tokens', payload: { last_used_at: '2026-11-07T20:00:00.000Z' }, filters: [['id', 5]] });
  });

  it('(6.0.2 AT6) a refused token does not get a last-used time', async () => {
    tokenRow = storedRow({ revoked_at: '2026-11-01T00:00:00Z' });
    await route(async () => ({}))(request('GET', '/api/v1/sites', { headers: bearer() }), undefined);
    expect(writes()).toHaveLength(0);
  });

  it('(6.0.2 AT6) an Admin revokes a token, and the token is then refused', async () => {
    signedInAs(admin);
    revokeRow = { id: 5, created_by: 'admin-1', revoked_at: null };
    const response = await revokeToken(request('DELETE', '/api/v1/admin/tokens/5'), idParams('5'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: 5 });
    const [update] = writes();
    expect(update.payload?.revoked_at).toEqual(expect.any(String));
    expect(update.filters).toEqual([['id', 5], ['created_by', 'admin-1'], ['revoked_at', null]]);

    tokenRow = storedRow({ revoked_at: update.payload?.revoked_at });
    const after = await route(async () => ({}))(request('GET', '/api/v1/sites', { headers: bearer() }), undefined);
    expect(after.status).toBe(401);
  });

  it('(6.0.2 AT6) revoking a token twice returns 200 and changes nothing', async () => {
    signedInAs(admin);
    revokeRow = { id: 5, created_by: 'admin-1', revoked_at: '2026-11-01T00:00:00Z' };
    const response = await revokeToken(request('DELETE', '/api/v1/admin/tokens/5'), idParams('5'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: 5 });
    expect(writes()).toHaveLength(0);
  });

  it.each(['999', 'abc', '-1', '1.5', '99999999999999999999'])('(6.0.2 AT6) revoking token %s returns 404', async (id) => {
    signedInAs(admin);
    revokeRow = null;
    const response = await revokeToken(request('DELETE', `/api/v1/admin/tokens/${id}`), idParams(id));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Token not found.' });
    expect(writes()).toHaveLength(0);
  });
});

describe('a Steward and tokens (6.0.2 AT7)', () => {
  const forbidden = { error: 'Only an Admin can manage tokens.' };

  it('(6.0.2 AT7) an Admin lists the tokens', async () => {
    signedInAs(admin);
    expect((await listTokens(request('GET', '/api/v1/admin/tokens'), undefined)).status).toBe(200);
  });

  it('(6.0.2 AT7) a Steward cannot list tokens', async () => {
    signedInAs(steward);
    listRows = [storedRow()];
    const response = await listTokens(request('GET', '/api/v1/admin/tokens'), undefined);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual(forbidden);
    expect(calls).toHaveLength(0);
  });

  it('(6.0.2 AT7) a Steward cannot create a token', async () => {
    signedInAs(steward);
    const response = await createToken(request('POST', '/api/v1/admin/tokens', { body: { name: 'a', expiresAt: '2026-12-31' } }), undefined);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual(forbidden);
    expect(calls).toHaveLength(0);
  });

  it('(6.0.2 AT7) a Steward cannot revoke a token', async () => {
    signedInAs(steward);
    revokeRow = { id: 5, created_by: 'admin-1', revoked_at: null };
    const response = await revokeToken(request('DELETE', '/api/v1/admin/tokens/5'), idParams('5'));
    expect(response.status).toBe(403);
    expect(calls).toHaveLength(0);
  });

  it('(6.0.2 AT7) someone who is not signed in gets 401, and an unapproved Admin gets 403', async () => {
    expect((await listTokens(request('GET', '/api/v1/admin/tokens'), undefined)).status).toBe(401);
    signedInAs({ ...admin, app_metadata: { role: 'admin', authenticated: false } });
    expect((await listTokens(request('GET', '/api/v1/admin/tokens'), undefined)).status).toBe(403);
  });
});

describe('each Admin manages only their own tokens (#668)', () => {
  const tokenOfA = () => storedRow({ id: 5, name: 'Visualization group', created_by: 'admin-1' });
  const tokenOfB = () => storedRow({ id: 7, name: 'Mapping group', created_by: 'admin-2' });
  const revokes = () => calls.filter((call) => call.payload && 'revoked_at' in call.payload);

  it('(#668) the list of Admin B does not contain the token of Admin A', async () => {
    listRows = [tokenOfA(), tokenOfB()];
    signedInAs(otherAdmin);
    const body = await (await listTokens(request('GET', '/api/v1/admin/tokens'), undefined)).json();
    expect(body.map((token: { id: number }) => token.id)).toEqual([7]);
    expect(calls[0].filters).toEqual([['created_by', 'admin-2']]);

    signedInAs(admin);
    const own = await (await listTokens(request('GET', '/api/v1/admin/tokens'), undefined)).json();
    expect(own.map((token: { id: number }) => token.id)).toEqual([5]);
  });

  it('(#668) an Admin with no tokens of their own gets an empty list, not the tokens of others', async () => {
    listRows = [tokenOfA()];
    signedInAs(otherAdmin);
    const response = await listTokens(request('GET', '/api/v1/admin/tokens'), undefined);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([]);
  });

  it('(#668) Admin B cannot revoke the token of Admin A: 404 and nothing is revoked', async () => {
    revokeRow = { id: 5, created_by: 'admin-1', revoked_at: null };
    signedInAs(otherAdmin);
    const response = await revokeToken(request('DELETE', '/api/v1/admin/tokens/5'), idParams('5'));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Token not found.' });
    expect(revokes()).toHaveLength(0);
    expect(calls[0].filters).toEqual([['id', 5], ['created_by', 'admin-2']]);
  });

  it('(#668) a revoked token of another Admin is also 404, so its state does not show', async () => {
    revokeRow = { id: 5, created_by: 'admin-1', revoked_at: '2026-11-01T00:00:00Z' };
    signedInAs(otherAdmin);
    const response = await revokeToken(request('DELETE', '/api/v1/admin/tokens/5'), idParams('5'));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Token not found.' });
  });

  it('(#668) Admin A still revokes their own token, and the update is limited to that Admin', async () => {
    revokeRow = { id: 5, created_by: 'admin-1', revoked_at: null };
    signedInAs(admin);
    const response = await revokeToken(request('DELETE', '/api/v1/admin/tokens/5'), idParams('5'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: 5 });
    const [update] = revokes();
    expect(update.filters).toContainEqual(['created_by', 'admin-1']);
  });

  it('(#668) an unapproved Admin and a signed-out caller cannot revoke, and nothing is read', async () => {
    revokeRow = { id: 5, created_by: 'admin-1', revoked_at: null };
    expect((await revokeToken(request('DELETE', '/api/v1/admin/tokens/5'), idParams('5'))).status).toBe(401);
    signedInAs({ ...admin, app_metadata: { role: 'admin', authenticated: false } });
    expect((await revokeToken(request('DELETE', '/api/v1/admin/tokens/5'), idParams('5'))).status).toBe(403);
    expect(calls).toHaveLength(0);
  });

  it('(#668) a Steward cannot list or revoke the token of an Admin', async () => {
    listRows = [tokenOfA()];
    revokeRow = { id: 5, created_by: 'admin-1', revoked_at: null };
    signedInAs(steward);
    expect((await listTokens(request('GET', '/api/v1/admin/tokens'), undefined)).status).toBe(403);
    expect((await revokeToken(request('DELETE', '/api/v1/admin/tokens/5'), idParams('5'))).status).toBe(403);
    expect(calls).toHaveLength(0);
  });
});
