import nextConfig from '../../next.config';

// #559: every page and API response carries the anti-framing and no-sniff headers.
describe('(#559) security headers', () => {
  it('sets the headers on every path, and allows only same-origin framing', async () => {
    const rules = await nextConfig.headers!();
    const all = rules.find((rule) => rule.source === '/(.*)');
    const headers = Object.fromEntries((all?.headers ?? []).map((h) => [h.key, h.value]));
    expect(headers).toEqual({
      'X-Frame-Options': 'SAMEORIGIN',
      'Content-Security-Policy': "frame-ancestors 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
  });
});
