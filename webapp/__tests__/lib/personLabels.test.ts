/** @jest-environment node */
import { createServerSupabase } from '@/utils/supabase/server';
import { formatPersonLabel, getPersonLabels } from '@/lib/personLabels';

jest.mock('@/utils/supabase/server', () => ({ createServerSupabase: jest.fn() }));

type Result = { data: unknown; error: { message: string } | null };

/** A client whose person_logins read and people reads return the given results, in order. */
function fakeDb(logins: Result, ...people: Result[]) {
  const peopleReads = [...people];
  const chain = (result: () => Result) => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'in', 'overrideTypes']) q[m] = () => q;
    q.then = (resolve: (r: Result) => unknown) => Promise.resolve(result()).then(resolve);
    return q;
  };
  const from = jest.fn((table: string) => chain(() => (table === 'person_logins' ? logins : (peopleReads.shift() as Result))));
  (createServerSupabase as jest.Mock).mockReturnValue({ from });
  return from;
}

const person = (id: number, name: string, mergedInto: number | null = null) => ({
  id, member_no: `SAPAA-${String(id).padStart(6, '0')}`, display_name: name, merged_into: mergedInto,
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('(1.0.7 MA-connect) getPersonLabels', () => {
  it('maps a login to its person with the display name and the member number', async () => {
    fakeDb({ data: [{ auth_user_id: 'l1', people: person(123, 'Frank Potter') }], error: null });

    const labels = await getPersonLabels(['l1']);

    expect(labels.get('l1')).toEqual({
      personId: 123, memberNo: 'SAPAA-000123', displayName: 'Frank Potter', label: 'Frank Potter · SAPAA-000123',
    });
    expect(formatPersonLabel('Frank Potter', 'SAPAA-000123')).toBe('Frank Potter · SAPAA-000123');
  });

  it('gives two logins of one person the same member number', async () => {
    fakeDb({
      data: [{ auth_user_id: 'l1', people: person(5, 'Frank') }, { auth_user_id: 'l2', people: person(5, 'Frank') }],
      error: null,
    });
    const labels = await getPersonLabels(['l1', 'l2']);
    expect(labels.get('l1')?.memberNo).toBe(labels.get('l2')?.memberNo);
  });

  it('follows a merged person to the person it was merged into, over more than one step', async () => {
    const from = fakeDb(
      { data: [{ auth_user_id: 'l1', people: person(7, 'Frank (old)', 6) }], error: null },
      { data: [person(6, 'Frank (older)', 5)], error: null },
      { data: [person(5, 'Frank Potter')], error: null }
    );
    const labels = await getPersonLabels(['l1']);
    expect(labels.get('l1')?.label).toBe('Frank Potter · SAPAA-000005');
    expect(from).toHaveBeenCalledTimes(3);
  });

  it('leaves out a login with no person, and reads nothing for null, undefined and empty ids', async () => {
    const from = fakeDb({ data: [{ auth_user_id: 'l1', people: null }], error: null });
    expect((await getPersonLabels(['l1'])).size).toBe(0);
    from.mockClear();
    expect((await getPersonLabels([null, undefined, ''])).size).toBe(0);
    expect(from).not.toHaveBeenCalled();
  });

  it('asks once for a login that appears twice', async () => {
    const from = fakeDb({ data: [], error: null });
    await getPersonLabels(['l1', 'l1']);
    expect(from).toHaveBeenCalledTimes(1);
  });

  it('returns an empty map, not an error, when the read fails', async () => {
    fakeDb({ data: null, error: { message: 'boom' } });
    expect((await getPersonLabels(['l1'])).size).toBe(0);
    expect(console.error).toHaveBeenCalled();
  });

  it('returns an empty map when a merged person cannot be followed (read fails)', async () => {
    fakeDb({ data: [{ auth_user_id: 'l1', people: person(7, 'Frank', 5) }], error: null }, { data: null, error: { message: 'boom' } });
    expect((await getPersonLabels(['l1'])).size).toBe(0);
  });
});
