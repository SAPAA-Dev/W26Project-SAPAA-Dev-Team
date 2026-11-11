/** @jest-environment node */
const mockRpc = jest.fn();

jest.mock('@/utils/supabase/server', () => ({
  createAnonSupabase: () => ({ rpc: mockRpc }),
}));

import { GET } from '@/app/api/access-terms/route';

beforeEach(() => jest.resetAllMocks());

it('(5.0.8 AT3) returns only the active version and terms without caching', async () => {
  mockRpc.mockResolvedValue({
    data: [{ version: 4, term_one: 'First', term_two: 'Second', updated_by: 'not public' }], error: null,
  });
  const response = await GET();
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toEqual({ version: 4, terms: ['First', 'Second'] });
  expect(mockRpc).toHaveBeenCalledWith('get_active_access_terms');
});

it('(5.0.8 AT9) reads the current version on every request', async () => {
  mockRpc.mockResolvedValueOnce({ data: [{ version: 3, term_one: 'Old first', term_two: 'Old second' }], error: null })
    .mockResolvedValueOnce({ data: [{ version: 4, term_one: 'New first', term_two: 'New second' }], error: null });
  expect(await (await GET()).json()).toEqual({ version: 3, terms: ['Old first', 'Old second'] });
  expect(await (await GET()).json()).toEqual({ version: 4, terms: ['New first', 'New second'] });
  expect(mockRpc).toHaveBeenCalledTimes(2);
});

it.each([
  ['a database error', null, { message: 'database unavailable' }],
  ['no active version', [], null],
  ['more than one active version', [{ version: 1 }, { version: 2 }], null],
  ['a blank term', [{ version: 1, term_one: ' ', term_two: 'Second' }], null],
  ['an invalid version ID', [{ version: 0, term_one: 'First', term_two: 'Second' }], null],
])('(5.0.8 AT9) does not return old or empty terms for %s', async (_label, data, error) => {
  mockRpc.mockResolvedValue({ data, error });
  const response = await GET();
  expect(response.status).toBe(503);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toEqual({ error: 'The access terms are not available.' });
});

it('(5.0.8 AT9) returns an error when the read fails', async () => {
  mockRpc.mockRejectedValue(new Error('connection failed'));
  expect((await GET()).status).toBe(503);
});
