jest.mock('@/utils/supabase/server', () => ({ createServerSupabase: jest.fn(), createClient: jest.fn() }));

import { naturalnessOf } from '@/lib/api/v1/server/db';

describe('naturalnessOf (F012 AT2, F012 AT3, #476)', () => {
  it.each([
    ['4', 4, 'Excellent'],
    ['3', 3, 'Good'],
    [' 2 ', 2, 'Fair'],
    ['1', 1, 'Poor'],
  ])('(F012 AT2) reads the bare score %s from an older report as %i (%s)', (value, score, label) => {
    expect(naturalnessOf(value)).toEqual({ score, label });
  });

  it.each([
    ['4 = Great', 4],
    ['4 - Great', 4],
    ['4 – Great', 4],
    ['4 = Excellent', 4],
    ['4=great', 4],
    ['Great', 4],
    ['Great - some disturbance', 4],
    ['3 = Good', 3],
    ['2 = Fair', 2],
    ['1 = Poor', 1],
  ])('(F012 AT2) reads the stored score %s as %i, as the report detail shows it', (value, score) => {
    expect(naturalnessOf(value)).toEqual({ score, label: value });
  });

  it('(F012 AT2) keeps reading the worded answers', () => {
    expect(naturalnessOf('Good - some disturbance')).toEqual({ score: 3, label: 'Good - some disturbance' });
    expect(naturalnessOf('Poor trail conditions')).toEqual({ score: 1, label: 'Poor trail conditions' });
  });

  it('(F012 AT2) keeps a worded answer with text before the scale word', () => {
    expect(naturalnessOf('Very good')).toEqual({ score: 3, label: 'Very good' });
    expect(naturalnessOf('Very Good - minor weeds')).toEqual({ score: 3, label: 'Very Good - minor weeds' });
  });

  it.each(['0', '5', '44', '4.5', '0 = Poor', '5 = Great', 'Greatness', 'n/a', '', null, undefined])(
    '(F012 AT3) gives no score for %p',
    (value) => {
      expect(naturalnessOf(value)).toBeNull();
    }
  );

  it.each(['4Great', '4 Great', '2 = Great', '1 = Excellent', '3: Poor'])(
    '(F012 AT3) gives no score when the separator is missing or the number disagrees with the word: %p',
    (value) => {
      expect(naturalnessOf(value)).toBeNull();
    }
  );
});
