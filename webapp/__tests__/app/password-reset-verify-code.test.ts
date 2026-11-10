jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: unknown, init?: { status?: number }) => {
      const response = {
        status: init?.status ?? 200,
        json: async () => body,
        cookies: { set: jest.fn() },
      };
      return response;
    }),
  },
}));

jest.mock('next/headers', () => ({
  cookies: jest.fn(),
}));

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}));

import { POST } from '@/app/auth/password-reset/verify-code/route';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { clearRateLimits } from '@/lib/rateLimit';

function makeRequest(body: unknown, address: string | null = null) {
  return {
    url: 'http://localhost:3000/auth/password-reset/verify-code',
    headers: { get: (name: string) => (name === 'x-forwarded-for' ? address : null) },
    json: async () => {
      if (body === undefined) throw new Error('no body');
      return body;
    },
  };
}

describe('POST /auth/password-reset/verify-code', () => {
  const mockVerifyOtp = jest.fn();
  const mockCookieStore = { getAll: jest.fn(() => []), set: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    clearRateLimits();
    (cookies as jest.Mock).mockResolvedValue(mockCookieStore);
    (createServerClient as jest.Mock).mockReturnValue({ auth: { verifyOtp: mockVerifyOtp } });
    mockVerifyOtp.mockResolvedValue({ data: { session: { access_token: 'a' } }, error: null });
  });

  it('5.0.2 AT2: rejects a code that is not six digits without verifying', async () => {
    const response = await POST(makeRequest({ email: 'e@example.com', code: '12ab' }) as never);

    expect(response.status).toBe(400);
    expect(mockVerifyOtp).not.toHaveBeenCalled();
  });

  it('5.0.2 AT2: rejects the code on error from verifyOtp', async () => {
    mockVerifyOtp.mockResolvedValue({ data: { session: null }, error: { message: 'invalid' } });

    const response = await POST(makeRequest({ email: 'e@example.com', code: '123456' }) as never);

    expect(response.status).toBe(400);
  });

  it('5.0.2 AT2: verifies the code with email type and keeps session in same browser', async () => {
    const response = await POST(makeRequest({ email: 'E@Example.com ', code: ' 654321 ' }) as never);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.verified).toBe(true);
    expect(mockVerifyOtp).toHaveBeenCalledWith({ email: 'e@example.com', token: '654321', type: 'email' });
  });

  describe('rate limit (#425)', () => {
    const tryCode = (email: string, address = '203.0.113.1') =>
      POST(makeRequest({ email, code: '000000' }, address) as never);

    beforeEach(() => {
      mockVerifyOtp.mockResolvedValue({ data: { session: null }, error: { message: 'invalid', status: 403 } });
    });

    it('blocks the sixth attempt for one email before it reaches Supabase', async () => {
      for (let attempt = 0; attempt < 5; attempt++) {
        expect((await tryCode('victim@example.com')).status).toBe(400);
      }

      const response = await tryCode('victim@example.com');

      expect(response.status).toBe(429);
      expect((await response.json()).error).toBe('Too many attempts. Try again in a few minutes.');
      expect(mockVerifyOtp).toHaveBeenCalledTimes(5);
    });

    it('still checks the code for another email when one email is blocked', async () => {
      for (let attempt = 0; attempt < 6; attempt++) await tryCode('victim@example.com');

      const response = await tryCode('other@example.com');

      expect(response.status).toBe(400);
      expect(mockVerifyOtp).toHaveBeenLastCalledWith({ email: 'other@example.com', token: '000000', type: 'email' });
    });

    it('blocks the twenty-first attempt from one address across different emails', async () => {
      for (let attempt = 0; attempt < 20; attempt++) {
        expect((await tryCode(`user${attempt}@example.com`)).status).toBe(400);
      }

      const blocked = await tryCode('new@example.com');
      const otherAddress = await tryCode('new@example.com', '198.51.100.7');

      expect(blocked.status).toBe(429);
      expect(otherAddress.status).toBe(400);
      expect(mockVerifyOtp).toHaveBeenCalledTimes(21);
    });

    it('tells the user to wait when Supabase limits the code check', async () => {
      mockVerifyOtp.mockResolvedValue({
        data: { session: null },
        error: { message: 'Request rate limit reached', status: 429 },
      });

      const response = await tryCode('steward@example.com');

      expect(response.status).toBe(429);
      expect((await response.json()).error).toBe('Too many attempts right now. Try again in a few minutes.');
    });
  });
});
