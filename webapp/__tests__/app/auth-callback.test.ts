jest.mock('next/server', () => ({
  NextResponse: {
    redirect: jest.fn((url: string) => ({ location: url })),
  },
}));

jest.mock('next/headers', () => ({
  cookies: jest.fn(async () => ({ getAll: () => [], set: jest.fn() })),
}));

let mockCurrentUser: Record<string, unknown> = {};
let mockExchangeError: { message: string } | null = null;

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(() => ({
    auth: {
      exchangeCodeForSession: jest.fn(async () =>
        mockExchangeError
          ? { data: { session: null }, error: mockExchangeError }
          : { data: { session: { user: mockCurrentUser } }, error: null }
      ),
    },
  })),
}));

const mockUpdateUserById = jest.fn(async () => ({ data: {}, error: null }));

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    auth: { admin: { updateUserById: mockUpdateUserById } },
  })),
}));

import { GET } from '@/app/auth/callback/route';

function callback(query: string) {
  return GET({
    url: `http://localhost:3000/auth/callback?code=abc${query}`,
    headers: { get: () => null },
  } as unknown as Parameters<typeof GET>[0]) as unknown as Promise<{ location: string }>;
}

const approvedUser = {
  id: 'u1',
  email: 'approved@example.com',
  created_at: '2020-01-01T00:00:00Z',
  app_metadata: { role: 'steward', authenticated: true },
};

const unapprovedUser = {
  id: 'u2',
  email: 'pending@example.com',
  created_at: '2020-01-01T00:00:00Z',
  app_metadata: { role: 'steward', authenticated: false },
};

beforeEach(() => {
  jest.clearAllMocks();
  mockCurrentUser = approvedUser;
  mockExchangeError = null;
});

describe('OAuth callback next parameter', () => {
  it('redirects to a same-site path', async () => {
    const res = await callback('&next=/profile');
    expect(res.location).toBe('http://localhost:3000/profile');
  });

  it('defaults to /sites with no next', async () => {
    const res = await callback('');
    expect(res.location).toBe('http://localhost:3000/sites');
  });

  it.each(['.evil.com', '//evil.com', '/\\evil.com', 'https://evil.com', '@evil.com'])(
    'falls back to /sites for %s',
    async (next) => {
      const res = await callback(`&next=${encodeURIComponent(next)}`);
      expect(res.location).toBe('http://localhost:3000/sites');
    }
  );

  it('redirects on the browser host in development, not Next.js origin', async () => {
    const previous = process.env.NODE_ENV;
    (process.env as Record<string, string>).NODE_ENV = 'development';
    try {
      const res = await GET({
        url: 'http://localhost:3000/auth/callback?code=abc&next=/reset-password',
        headers: { get: (name: string) => (name === 'host' ? '127.0.0.1:3000' : null) },
      } as unknown as Parameters<typeof GET>[0]) as unknown as { location: string };

      expect(res.location).toBe('http://127.0.0.1:3000/reset-password');
    } finally {
      (process.env as Record<string, string>).NODE_ENV = previous ?? 'test';
    }
  });
});

describe('OAuth callback access-request gate (US 5.0.6)', () => {
  it('(5.0.6 AT2) sends an unapproved user to the access-request form', async () => {
    mockCurrentUser = unapprovedUser;

    const res = await callback('');

    expect(res.location).toBe('http://localhost:3000/access-request');
  });

  it('(5.0.6 AT2) ignores next for an unapproved user', async () => {
    mockCurrentUser = unapprovedUser;

    const res = await callback('&next=/profile');

    expect(res.location).toBe('http://localhost:3000/access-request');
  });

  it('(5.0.6 AT2) sets a new OAuth user unapproved and sends them to the form', async () => {
    mockCurrentUser = {
      id: 'u3',
      email: 'new@example.com',
      created_at: new Date().toISOString(),
      app_metadata: {},
    };

    const res = await callback('');

    expect(mockUpdateUserById).toHaveBeenCalledWith('u3', {
      app_metadata: expect.objectContaining({ authenticated: false, role: 'steward' }),
    });
    expect(res.location).toBe('http://localhost:3000/access-request');
  });

  it('(5.0.6 AT8) lets an approved OAuth user continue to next', async () => {
    mockCurrentUser = approvedUser;

    const res = await callback('&next=/profile');

    expect(res.location).toBe('http://localhost:3000/profile');
    expect(mockUpdateUserById).not.toHaveBeenCalled();
  });

  it('(5.0.6 AT10) a failed exchange goes to the error page and creates no request', async () => {
    mockCurrentUser = unapprovedUser;
    mockExchangeError = { message: 'access_denied' };

    const res = await callback('&next=/profile');

    expect(res.location).toBe('http://localhost:3000/auth/auth-code-error');
    expect(mockUpdateUserById).not.toHaveBeenCalled();
  });
});
