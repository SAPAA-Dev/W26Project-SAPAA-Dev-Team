// Each response gets a cookie jar. It is not enumerable, so toEqual ignores it.
function withCookies<T extends object>(response: T): T {
  const jar = new Map<string, { name: string; value: string }>();
  const cookies = {
    getAll: () => [...jar.values()],
    set: (nameOrCookie: string | { name: string; value: string }, value?: string) => {
      const cookie = typeof nameOrCookie === 'string' ? { name: nameOrCookie, value: value! } : nameOrCookie;
      jar.set(cookie.name, cookie);
    },
  };
  return Object.defineProperty(response, 'cookies', { value: cookies, enumerable: false });
}

jest.mock('next/server', () => ({
  NextResponse: {
    next: jest.fn(() => withCookies({ type: 'next' })),
    redirect: jest.fn((url: URL) => withCookies({ type: 'redirect', location: url.toString() })),
    json: jest.fn((body, init) => withCookies({ type: 'json', status: init?.status ?? 200, body })),
  },
}));

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}));

import { createServerClient } from '@supabase/ssr';
import { middleware } from '@/middleware';

// rotate: getUser() refreshes the session and writes a new auth cookie, as supabase-js does.
function signedInAs(user: unknown, rotate = false) {
  const from = jest.fn();
  (createServerClient as jest.Mock).mockImplementation((_url, _key, options) => ({
    from,
    auth: {
      getUser: jest.fn(async () => {
        if (rotate) options.cookies.setAll([{ name: 'sb-auth', value: 'rotated', options: {} }]);
        return { data: { user } };
      }),
    },
  }));
  return { from };
}

function makeRequest(path: string, method = 'GET', headers: Record<string, string> = {}) {
  const url = new URL(`http://localhost${path}`);
  return {
    method,
    headers: new Headers(headers),
    nextUrl: { pathname: url.pathname, clone: () => new URL(url.toString()) },
    cookies: { getAll: () => [], set: jest.fn() },
  } as unknown as Parameters<typeof middleware>[0];
}

const unapproved = { id: 'u1', app_metadata: { role: 'steward', authenticated: false } };
const approved = { id: 'u2', app_metadata: { role: 'steward', authenticated: true } };

describe('access terms route (5.0.8 AT9)', () => {
  it.each([['signed-out', null], ['awaiting approval', unapproved], ['approved', approved]])(
    'lets a user who is %s read the active terms', async (_label, user) => {
      signedInAs(user);
      expect(await middleware(makeRequest('/api/access-terms'))).toEqual({ type: 'next' });
    }
  );

  it('does not expose other paths or methods for an unapproved user', async () => {
    signedInAs(unapproved);
    expect((await middleware(makeRequest('/api/access-terms/old'))).status).toBe(403);
    expect((await middleware(makeRequest('/api/access-terms', 'POST'))).status).toBe(403);
  });

  it.each([['signed out', null], ['awaiting approval', unapproved]])(
    '(#675) lets a visitor who is %s read the full terms',
    async (_label, user) => {
      const { from } = signedInAs(user);
      expect(await middleware(makeRequest('/terms'))).toEqual({ type: 'next' });
      expect(from).not.toHaveBeenCalled();
    },
  );

  it.each([['/terms', 'POST'], ['/terms', 'HEAD'], ['/terms/history', 'GET']])(
    '(#675) keeps %s %s behind sign-in',
    async (route, method) => {
      signedInAs(null);
      expect(await middleware(makeRequest(route, method))).toEqual({
        type: 'redirect', location: 'http://localhost/login',
      });
    },
  );

  it('(#675) keeps non-public terms requests behind approval', async () => {
    signedInAs(unapproved);
    expect(await middleware(makeRequest('/terms/history'))).toEqual({
      type: 'redirect', location: 'http://localhost/sites',
    });
    expect((await middleware(makeRequest('/terms', 'POST'))).status).toBe(403);
  });
});

describe('middleware approval gate (US 3.0.8, #5)', () => {
  it('redirects a signed-out user to /login (5.0.4 AT1)', async () => {
    signedInAs(null);
    const res = await middleware(makeRequest('/sites'));
    expect(res).toEqual({ type: 'redirect', location: 'http://localhost/login' });
  });

  it('lets an approved user through', async () => {
    signedInAs(approved);
    const res = await middleware(makeRequest('/detail/Some%20Site'));
    expect(res).toEqual({ type: 'next' });
  });

  it('opens the new sites page for an approved user and keeps the query and auth cookie', async () => {
    signedInAs(approved, true);
    const response = await middleware(makeRequest('/sites?view=map'));
    expect(response).toEqual({ type: 'redirect', location: 'http://localhost/v2/sites?view=map' });
    expect(response.cookies.getAll()).toEqual([expect.objectContaining({ name: 'sb-auth', value: 'rotated' })]);
  });

  it('regression guard: lets an approved user load the new sites page without onboarding (5.0.9 AT3, AT7)', async () => {
    const { from } = signedInAs(approved);
    expect(await middleware(makeRequest('/v2/sites'))).toEqual({ type: 'next' });
    expect(from).not.toHaveBeenCalled();
  });

  it('does not redirect a server action on the old sites page', async () => {
    signedInAs(approved);
    expect(await middleware(makeRequest('/sites', 'POST'))).toEqual({ type: 'next' });
  });

  it('regression guard: keeps an unapproved user on /sites for the status screen (5.0.9 AT1, AT2)', async () => {
    const { from } = signedInAs(unapproved, true);
    const response = await middleware(makeRequest('/sites?userId=another-applicant'));
    expect(response).toEqual({ type: 'next' });
    expect(response.cookies.getAll()).toEqual([expect.objectContaining({ name: 'sb-auth', value: 'rotated' })]);
    expect(from).not.toHaveBeenCalled();
  });

  it.each(['/access-request', '/api/v1/me'])('regression guard: redirects signed-out %s without a database read (5.0.9 AT6)', async (path) => {
    const { from } = signedInAs(null);
    expect(await middleware(makeRequest(path))).toEqual({
      type: 'redirect',
      location: 'http://localhost/login',
    });
    expect(from).not.toHaveBeenCalled();
  });

  it('redirects an unapproved user from another page to /sites', async () => {
    signedInAs(unapproved);
    const res = await middleware(makeRequest('/detail/Some%20Site?tab=reports'));
    expect(res).toEqual({ type: 'redirect', location: 'http://localhost/sites' });
  });

  it('lets an unapproved user load the access-request form (5.0.6 AT6)', async () => {
    signedInAs(unapproved);
    expect(await middleware(makeRequest('/access-request'))).toEqual({ type: 'next' });
  });

  it('lets an unapproved user post the access request (5.0.6 AT6)', async () => {
    signedInAs(unapproved);
    expect(await middleware(makeRequest('/api/access-request', 'POST'))).toEqual({ type: 'next' });
  });

  it('still redirects an unapproved user from another page to /sites (5.0.6 AT6)', async () => {
    signedInAs(unapproved);
    expect(await middleware(makeRequest('/access-request/preview'))).toEqual({
      type: 'redirect',
      location: 'http://localhost/sites',
    });
  });

  it('keeps a rotated auth cookie on the access-request form (5.0.6 AT6)', async () => {
    signedInAs(unapproved, true);
    const res = await middleware(makeRequest('/access-request'));
    expect(res).toEqual({ type: 'next' });
    expect(res.cookies.getAll()).toEqual([expect.objectContaining({ name: 'sb-auth', value: 'rotated' })]);
  });

  it('treats a user with no approval flag as unapproved', async () => {
    signedInAs({ id: 'u3', app_metadata: {} });
    const res = await middleware(makeRequest('/profile'));
    expect(res).toEqual({ type: 'redirect', location: 'http://localhost/sites' });
  });

  it('returns 403 to an unapproved user calling an API route', async () => {
    signedInAs(unapproved);
    const res = await middleware(makeRequest('/api/profile'));
    expect(res.status).toBe(403);
  });

  it('returns 403 to an unapproved user posting a server action, even on /sites', async () => {
    signedInAs(unapproved);
    const res = await middleware(makeRequest('/sites', 'POST'));
    expect(res.status).toBe(403);
  });

  it.each(['/login', '/signup', '/auth/callback', '/error'])(
    'lets an unapproved user reach %s',
    async (path) => {
      signedInAs(unapproved);
      const res = await middleware(makeRequest(path));
      expect(res).toEqual({ type: 'next' });
    }
  );

  it.each(['/loginfoo', '/errors'])('does not treat %s as an auth page', async (path) => {
    signedInAs(unapproved);
    const res = await middleware(makeRequest(path));
    expect(res).toEqual({ type: 'redirect', location: 'http://localhost/sites' });
  });

  it.each([
    ['a redirect to /sites', '/profile', 'GET'],
    ['a 403', '/api/profile', 'GET'],
  ])('keeps a rotated auth cookie on %s', async (_name, path, method) => {
    signedInAs(unapproved, true);
    const res = await middleware(makeRequest(path, method));
    expect(res.cookies.getAll()).toEqual([expect.objectContaining({ name: 'sb-auth', value: 'rotated' })]);
  });

  it('keeps a rotated auth cookie on the redirect to /login', async () => {
    signedInAs(null, true);
    const res = await middleware(makeRequest('/sites'));
    expect(res.cookies.getAll()).toEqual([expect.objectContaining({ name: 'sb-auth', value: 'rotated' })]);
  });
});

describe('middleware user gallery routes (issue #369 AC3)', () => {
  const galleryRoutes = ['/api/user-gallery/homepage-upload', '/api/user-gallery/sir-upload'];

  it.each(galleryRoutes)('lets a signed-out GET reach %s so its route returns 401', async (path) => {
    signedInAs(null);
    expect(await middleware(makeRequest(path))).toEqual({ type: 'next' });
  });

  it.each(galleryRoutes)('still returns 403 to an unapproved GET on %s', async (path) => {
    signedInAs(unapproved);
    const response = await middleware(makeRequest(path));
    expect(response.status).toBe(403);
  });

  it.each(galleryRoutes)('still sends a signed-out POST on %s to /login', async (path) => {
    signedInAs(null);
    expect(await middleware(makeRequest(path, 'POST'))).toEqual({
      type: 'redirect',
      location: 'http://localhost/login',
    });
  });
});

describe('middleware personal access tokens (US 6.0.2)', () => {
  const bearer = { authorization: 'Bearer sapaa_pat_abc' };

  it('(6.0.2 AT2) lets a bearer token reach /api/v1 with no cookie check', async () => {
    signedInAs(null);
    (createServerClient as jest.Mock).mockClear();
    expect(await middleware(makeRequest('/api/v1/sites', 'GET', bearer))).toEqual({ type: 'next' });
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it('(6.0.2 AT2) still sends a signed-out request without a token to /login', async () => {
    signedInAs(null);
    expect(await middleware(makeRequest('/api/v1/sites'))).toEqual({ type: 'redirect', location: 'http://localhost/login' });
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('(6.0.2 AT3) answers a token on %s with 403 and never asks Supabase', async (method) => {
    signedInAs(null);
    (createServerClient as jest.Mock).mockClear();
    const res = await middleware(makeRequest('/api/v1/sites', method, bearer));
    expect(res).toEqual({ type: 'json', status: 403, body: { error: 'A token can only read data.' } });
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it('(6.0.2 AT3) a token GET still passes, and a write without a token is not given the token answer', async () => {
    signedInAs(null);
    expect(await middleware(makeRequest('/api/v1/sites', 'GET', bearer))).toEqual({ type: 'next' });
    expect(await middleware(makeRequest('/api/v1/sites', 'POST'))).toEqual({ type: 'redirect', location: 'http://localhost/login' });
  });

  it.each([
    ['a token on a page', '/v2/sites', { authorization: 'Bearer sapaa_pat_abc' }],
    ['a token on another /api route', '/api/gallery', { authorization: 'Bearer sapaa_pat_abc' }],
    ['a bearer that is not a SAPAA token', '/api/v1/sites', { authorization: 'Bearer eyJhbGciOi' }],
  ])('(6.0.2 AT4) does not skip the cookie check for %s', async (_name, path, headers) => {
    signedInAs(null);
    expect(await middleware(makeRequest(path, 'GET', headers))).toEqual({ type: 'redirect', location: 'http://localhost/login' });
  });

  it('(6.0.2 AT2) serves the CLI file to a signed-out request', async () => {
    signedInAs(null);
    expect(await middleware(makeRequest('/cli/sapaa.mjs'))).toEqual({ type: 'next' });
  });

  it('(6.0.2 AT2) keeps every other /cli path and method behind sign-in', async () => {
    signedInAs(null);
    expect(await middleware(makeRequest('/cli/other.mjs'))).toEqual({ type: 'redirect', location: 'http://localhost/login' });
    expect(await middleware(makeRequest('/cli/sapaa.mjs', 'POST'))).toEqual({ type: 'redirect', location: 'http://localhost/login' });
  });
});
