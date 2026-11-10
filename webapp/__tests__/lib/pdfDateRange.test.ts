import { inDateRange } from '@/lib/pdf/dateRange';

describe('inDateRange (F013)', () => {
  const report = { inspection_date: '2026-10-03', created_at: '2026-11-03T18:00:00Z' };

  it('uses the inspection date and includes both ends', () => {
    expect(inDateRange(report, '2026-10-03', '2026-10-03')).toBe(true);
    expect(inDateRange(report, '2026-11-01', '2026-11-30')).toBe(false);
  });

  it('falls back to the submission day when a report has no inspection date', () => {
    expect(inDateRange({ inspection_date: null, created_at: '2026-11-03T18:00:00Z' }, '2026-11-03', undefined)).toBe(true);
  });

  it('keeps every report when no range is set, and drops undated ones when it is', () => {
    expect(inDateRange({}, undefined, undefined)).toBe(true);
    expect(inDateRange({}, '2026-01-01', undefined)).toBe(false);
  });
});
