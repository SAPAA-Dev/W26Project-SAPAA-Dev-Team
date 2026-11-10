import { formatDate } from '@/lib/dates';

describe('display dates (#372)', () => {
  it('uses the full month on detail views and the short month in lists', () => {
    expect(formatDate('2026-10-30', 'long')).toBe('October 30, 2026');
    expect(formatDate('2026-10-30')).toBe('Oct 30, 2026');
  });

  it('keeps a calendar date on the same day in Edmonton', () => {
    expect(formatDate('2026-10-30', 'medium', { timeZone: 'America/Edmonton' })).toBe('Oct 30, 2026');
  });

  it('uses the Edmonton day by default when UTC has advanced to the next day', () => {
    const timestamp = '2026-10-31T01:00:00Z';

    expect(formatDate(timestamp)).toBe('Oct 30, 2026');
    expect(formatDate(timestamp, 'medium', { timeZone: 'UTC' })).toBe('Oct 31, 2026');
  });

  it('includes the Edmonton time for timestamps and leaves calendar dates as dates', () => {
    expect(formatDate('2026-10-31T01:00:00Z', 'medium', { includeTime: true })).toBe('Oct 30, 2026, 7:00 p.m.');
    expect(formatDate('2026-10-30', 'medium', { includeTime: true })).toBe('Oct 30, 2026');
  });

  it.each([null, '', 'not a date', '2026-02-30'])('shows the fallback for %s', (value) => {
    expect(formatDate(value)).toBe('No date');
    expect(formatDate(value, 'long', { missingLabel: 'Date not recorded' })).toBe('Date not recorded');
  });
});
