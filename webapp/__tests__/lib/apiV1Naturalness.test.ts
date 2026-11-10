jest.mock('@/utils/supabase/server', () => ({ createServerSupabase: jest.fn(), createClient: jest.fn() }));

import { naturalnessOf } from '@/lib/api/v1/server/db';

describe('naturalnessOf (F012)', () => {
  it.each([
    ['4', 4, 'Excellent'],
    ['3', 3, 'Good'],
    [' 2 ', 2, 'Fair'],
    ['1', 1, 'Poor'],
  ])('reads the bare score %s from an older report as %i (%s)', (value, score, label) => {
    expect(naturalnessOf(value)).toEqual({ score, label });
  });

  it('keeps reading the worded answers', () => {
    expect(naturalnessOf('Good - some disturbance')).toEqual({ score: 3, label: 'Good - some disturbance' });
  });

  it.each(['0', '5', '44', 'n/a', '', null, undefined])('gives no score for %p', (value) => {
    expect(naturalnessOf(value)).toBeNull();
  });
});
