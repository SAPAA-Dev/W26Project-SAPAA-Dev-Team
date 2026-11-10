import { clearRateLimits, isRateLimited, rateLimitKeyCount } from '@/lib/rateLimit';

describe('isRateLimited', () => {
  beforeEach(() => clearRateLimits());

  it('limits a key after the given number of requests in the window', () => {
    for (let index = 0; index < 3; index++) expect(isRateLimited('a', 3, 1000, 0)).toBe(false);
    expect(isRateLimited('a', 3, 1000, 10)).toBe(true);
    expect(isRateLimited('a', 3, 1000, 1001)).toBe(false);
  });

  it('drops the keys that no window still needs, so made-up keys do not pile up', () => {
    for (let index = 0; index < 100; index++) isRateLimited(`made-up-${index}`, 5, 1000, index);
    expect(rateLimitKeyCount()).toBe(100);
    isRateLimited('later', 5, 1000, 5000);
    expect(rateLimitKeyCount()).toBe(1);
  });

  it('keeps a key that a longer window still needs', () => {
    isRateLimited('email', 1, 60_000, 0);
    isRateLimited('token', 1, 1000, 5000);
    expect(isRateLimited('email', 1, 60_000, 5000)).toBe(true);
  });
});
