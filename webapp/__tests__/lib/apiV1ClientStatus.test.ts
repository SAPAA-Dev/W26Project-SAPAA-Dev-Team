import { api } from '@/lib/api/v1/client';

afterEach(() => jest.restoreAllMocks());

function html(status: number, redirectTo?: string) {
  const response = new Response('<p>Response page</p>', { status, headers: { 'Content-Type': 'text/html' } });
  if (redirectTo) {
    Object.defineProperties(response, {
      redirected: { value: true },
      url: { value: new URL(redirectTo, location.origin).href },
    });
  }
  return response;
}

it.each([502, 504])('(#685) preserves an HTML gateway status %s', async (status) => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(html(status));
  await expect(api.sites()).rejects.toMatchObject({ status, message: `Request failed (${status})` });
});

it('(#685) maps a same-origin redirect to the sign-in page to 401', async () => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(html(200, '/login?next=%2Fv2'));
  await expect(api.sites()).rejects.toMatchObject({ status: 401, message: 'Your session expired. Sign in again.' });
});

it('(#685) preserves the response status for an HTML page reached by another redirect', async () => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(html(503, '/maintenance'));
  await expect(api.sites()).rejects.toMatchObject({ status: 503 });
});
