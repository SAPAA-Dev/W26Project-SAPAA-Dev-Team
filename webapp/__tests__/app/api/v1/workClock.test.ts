/** @jest-environment node */
import { calls, fakeDb, opsOf, queue, queueRpc, resetFake, rpcCalls, signed } from '@/__mocks__/fakeDb';

jest.mock('@/lib/api/v1/server/db', () => ({
  ...jest.requireActual('@/lib/api/v1/server/db'),
  db: () => jest.requireActual('@/__mocks__/fakeDb').fakeDb(),
}));

import { HttpError, type Caller } from '@/lib/api/v1/server/auth';
import { clockIn, clockOut, listOpenWorkOrders } from '@/lib/api/v1/server/workClock';
import { signUpForWorkPartyRole } from '@/lib/api/v1/server/workParties';

void fakeDb;
const steward: Caller = { userId: 'u1', email: 's@x.ca', isAdmin: false };
const admin: Caller = { userId: 'a1', email: 'a@x.ca', isAdmin: true };

const IN = '2026-11-06T17:15:00.000Z'; // 10:15 in Edmonton
const OUT = '2026-11-06T18:45:00.000Z';

const orderRow = (over: Record<string, unknown> = {}) => ({
  id: 5,
  kind: 'repair',
  title: 'Replace the gate sign',
  location_note: 'North gate',
  target_date: '2026-11-20',
  status: 'open',
  sites_pa: { namesite: 'Riverlot 56' },
  ...over,
});
const entryRow = (over: Record<string, unknown> = {}) => ({
  id: 31,
  work_order_id: 5,
  clocked_in_at: IN,
  clocked_out_at: null,
  ...over,
});
const assignmentRow = (over: Record<string, unknown> = {}) => ({
  id: 41,
  work_order_id: 5,
  person_id: 9,
  assigned_by: null,
  status: 'reported_done',
  completed_condition_ids: [11],
  report_note: 'Gate fixed.',
  photo_path: 'u1/mine.jpg',
  reported_at: '2026-11-06T18:00:00.000Z',
  confirmed_at: null,
  people: { member_no: 'M-1', display_name: 'Pat Steward' },
  ...over,
});

const status = async (p: Promise<unknown>) => {
  try {
    await p;
    return 200;
  } catch (e) {
    return e instanceof HttpError ? e.status : 500;
  }
};
const message = async (p: Promise<unknown>) => p.then(() => '', (e: Error) => e.message);

beforeEach(() => resetFake());

describe('(US 11.0.3) who may use the clock', () => {
  it('(US 11.0.3) lets a steward, not only an admin, clock in', async () => {
    queue('work_orders', 'select', { data: { id: 5, status: 'open', audience: 'everyone' } });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_time_entries', 'select', { data: null });
    queue('work_order_time_entries', 'insert', { data: entryRow() });
    expect(await status(clockIn(steward, '5', new Date(IN)))).toBe(200);
    expect(opsOf('work_order_time_entries', 'insert')[0].steps).toEqual(
      expect.arrayContaining([['insert', [{ work_order_id: 5, user_id: 'u1', clocked_in_at: IN }]]]),
    );
  });

  it('(US 11.0.3) answers 400 for an id that is not a number', async () => {
    for (const id of ['abc', '0', '-1', '1.5', '']) {
      expect(await status(clockIn(steward, id))).toBe(400);
      expect(await status(clockOut(steward, id))).toBe(400);
    }
    expect(calls).toHaveLength(0);
  });
});

describe('(US 11.0.3) clock in', () => {
  it('(US 11.0.3 AT1) saves one 90-minute entry when the caller clocks in at 10:15 and out at 11:45', async () => {
    queue('work_orders', 'select', { data: { id: 5, status: 'open', audience: 'everyone' } });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_time_entries', 'select', { data: null });
    queue('work_order_time_entries', 'insert', { data: entryRow() });
    const started = await clockIn(steward, '5', new Date(IN));

    queue('work_order_time_entries', 'select', { data: entryRow() });
    queue('work_order_time_entries', 'update', { data: entryRow({ clocked_out_at: OUT }) });
    const stopped = await clockOut(steward, '5', new Date(OUT));

    expect(started).toEqual({ id: 31, workOrderId: 5, clockedInAt: IN, clockedOutAt: null, minutes: null });
    expect(stopped).toEqual({ id: 31, workOrderId: 5, clockedInAt: IN, clockedOutAt: OUT, minutes: 90 });
    expect(opsOf('work_order_time_entries', 'insert')).toHaveLength(1);
    const closed = opsOf('work_order_time_entries', 'update')[0];
    expect(closed.steps).toEqual(
      expect.arrayContaining([
        ['update', [{ clocked_out_at: OUT }]],
        ['eq', ['id', 31]],
        ['is', ['clocked_out_at', null]],
      ]),
    );
  });

  it('(US 11.0.3 AT1) refuses clock-in on a work order that is not open', async () => {
    queue('work_orders', 'select', { data: { id: 5, status: 'closed' } });
    expect(await message(clockIn(steward, '5'))).toBe('The work order is not open.');
    expect(opsOf('work_order_time_entries', 'insert')).toHaveLength(0);
  });

  it('(US 11.0.3 AT1) answers 404 for a work order that does not exist', async () => {
    queue('work_orders', 'select', { data: null });
    expect(await status(clockIn(steward, '5'))).toBe(404);
    expect(opsOf('work_order_time_entries', 'insert')).toHaveLength(0);
  });

  it('(#683, US 11.0.3 AT1) refuses a new clock on an everyone order without a linked person', async () => {
    queue('work_orders', 'select', { data: orderRow({ audience: 'everyone' }) });
    queue('person_logins', 'select', { data: null });
    queue('work_order_time_entries', 'select', { data: null });
    queue('work_order_time_entries', 'insert', { data: entryRow() });

    await expect(clockIn(steward, '5', new Date(IN))).rejects.toMatchObject({
      status: 403,
      message: 'Your account is not linked to a person. Ask an admin.',
    });
    expect(opsOf('work_order_time_entries', 'select')).toHaveLength(0);
    expect(opsOf('work_order_time_entries', 'insert')).toHaveLength(0);
  });

  it('(#683, US 11.0.3 AT1) keeps assigned-only orders hidden from a caller without a linked person', async () => {
    queue('work_orders', 'select', { data: orderRow({ audience: 'assigned' }) });
    queue('person_logins', 'select', { data: null });

    await expect(clockIn(steward, '5')).rejects.toMatchObject({
      status: 404,
      message: 'Work order not found.',
    });
    expect(opsOf('work_order_time_entries', 'insert')).toHaveLength(0);
  });

  it.each(['archived', 'inactive'])('(US 11.0.3 AT1) hides orders on an %s site and refuses clock-in', async () => {
    queue('work_orders', 'select', { data: [] }, { data: null });

    expect(await listOpenWorkOrders(steward)).toEqual([]);
    expect(await status(clockIn(steward, '5'))).toBe(404);
    expect(opsOf('work_order_time_entries', 'select')).toHaveLength(0);
    expect(opsOf('work_order_time_entries', 'insert')).toHaveLength(0);
    const reads = opsOf('work_orders', 'select');
    expect(reads).toHaveLength(2);
    for (const read of reads) {
      const columns = read.steps.find(([method]) => method === 'select')![1][0];
      expect(columns).toContain('sites_pa!inner(');
      expect(read.steps).toContainEqual(['is', ['sites_pa.archived_at', null]]);
      expect(read.steps).toContainEqual([
        'or', ['is_active.eq.true,is_active.is.null', { referencedTable: 'sites_pa' }],
      ]);
    }
  });

  it('(US 11.0.3 AT2) inserts one entry with no role field, so two roles cannot make two entries', async () => {
    queue('work_orders', 'select', { data: { id: 5, status: 'open', audience: 'everyone' } });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_time_entries', 'select', { data: null });
    queue('work_order_time_entries', 'insert', { data: entryRow() });
    await clockIn(steward, '5', new Date(IN));

    const inserted = opsOf('work_order_time_entries', 'insert')[0].steps.find(([m]) => m === 'insert')![1][0];
    expect(inserted).toEqual({ work_order_id: 5, user_id: 'u1', clocked_in_at: IN });
    expect(Object.keys(inserted as object)).not.toContain('role');
  });

  it('(US 11.0.3 AT2 regression guard) keeps one clock entry after two role sign-ups; the database test checks the unique index', async () => {
    queueRpc('sign_up_for_work_party_role',
      { data: { signed_up: true, missing_certifications: [] } },
      { data: { signed_up: true, missing_certifications: [] } });
    await signUpForWorkPartyRole(steward, '23', { role: 'first_aider' });
    await signUpForWorkPartyRole(steward, '23', { role: 'chainsaw_operator' });
    expect(rpcCalls).toHaveLength(2);

    queue('work_orders', 'select', { data: { id: 5, status: 'open', audience: 'everyone' } });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_time_entries', 'select', { data: null });
    queue('work_order_time_entries', 'insert', { data: entryRow() });
    await clockIn(steward, '5', new Date(IN));
    queue('work_orders', 'select', { data: { id: 5, status: 'open', audience: 'everyone' } });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_time_entries', 'select', { data: entryRow() });
    await clockIn(steward, '5', new Date(IN));
    queue('work_order_time_entries', 'select', { data: entryRow() });
    queue('work_order_time_entries', 'update', { data: entryRow({ clocked_out_at: OUT }) });
    expect(await clockOut(steward, '5', new Date(OUT))).toMatchObject({ minutes: 90 });
    expect(opsOf('work_order_time_entries', 'insert')).toHaveLength(1);

    queue('work_orders', 'select', { data: [orderRow()] });
    queue('work_order_time_entries', 'select', { data: [entryRow({ clocked_out_at: OUT })] });
    queue('work_order_assignments', 'select', { data: [] });
    queue('site_conditions', 'select', { data: [] });
    const [order] = await listOpenWorkOrders(steward);
    expect(order.totalMinutes).toBe(90);
  });

  it('(US 11.0.3 AT2) returns the open entry when a second clock-in races on the unique index', async () => {
    queue('work_orders', 'select', { data: { id: 5, status: 'open', audience: 'everyone' } });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_time_entries', 'select', { data: null });
    queue('work_order_time_entries', 'insert', {
      data: null,
      error: { message: 'duplicate key value violates unique constraint', code: '23505' },
    });
    queue('work_order_time_entries', 'select', { data: entryRow() });

    expect(await clockIn(steward, '5', new Date(OUT))).toMatchObject({ id: 31, clockedInAt: IN, clockedOutAt: null });
    expect(opsOf('work_order_time_entries', 'insert')).toHaveLength(1);
  });

  it('(US 11.0.4 AT3) answers 409 when a concurrent close holds the order lock', async () => {
    queue('work_orders', 'select', { data: { id: 5, status: 'open', audience: 'everyone' } });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_time_entries', 'select', { data: null });
    queue('work_order_time_entries', 'insert', {
      data: null,
      error: { message: 'The work order is not open.', code: 'PT409' },
    });

    await expect(clockIn(steward, '5', new Date(IN))).rejects.toMatchObject({
      status: 409,
      message: 'The work order is not open.',
    });
  });

  it('(US 11.0.3 AT3) returns the running entry on a second clock-in and inserts nothing', async () => {
    queue('work_orders', 'select', { data: { id: 5, status: 'open', audience: 'everyone' } });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_time_entries', 'select', { data: entryRow() });

    const again = await clockIn(steward, '5', new Date(OUT));

    expect(again).toEqual({ id: 31, workOrderId: 5, clockedInAt: IN, clockedOutAt: null, minutes: null });
    expect(opsOf('work_order_time_entries', 'insert')).toHaveLength(0);
  });
});

describe('(US 11.0.3) clock out', () => {
  it('(US 11.0.3 AT1) lets the caller stop an existing clock without reading its hidden site', async () => {
    queue('work_order_time_entries', 'select', { data: entryRow() });
    queue('work_order_time_entries', 'update', { data: entryRow({ clocked_out_at: OUT }) });

    expect(await clockOut(steward, '5', new Date(OUT))).toMatchObject({ id: 31, minutes: 90 });
    expect(opsOf('work_orders', 'select')).toHaveLength(0);
    expect(opsOf('person_logins', 'select')).toHaveLength(0);
    expect(opsOf('work_order_time_entries', 'select')[0].steps).toContainEqual(['eq', ['user_id', 'u1']]);
  });

  it('(US 11.0.3 AT1) refuses clock-out when the caller is not clocked in', async () => {
    queue('work_order_time_entries', 'select', { data: null });
    expect(await message(clockOut(steward, '5'))).toBe('You are not clocked in on this work order.');
    expect(opsOf('work_order_time_entries', 'update')).toHaveLength(0);
  });

  it('(US 11.0.3 AT4) answers 500 when the clock-out update fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    queue('work_order_time_entries', 'select', { data: entryRow() });
    queue('work_order_time_entries', 'update', { data: null, error: { message: 'boom' } });
    expect(await status(clockOut(steward, '5', new Date(OUT)))).toBe(500);
  });

  it('(US 11.0.3 AT4) answers 409 when another press already stopped the clock', async () => {
    queue('work_order_time_entries', 'select', { data: entryRow() });
    queue('work_order_time_entries', 'update', { data: null });
    expect(await message(clockOut(steward, '5', new Date(OUT)))).toBe(
      'The clock is not running. Reload and try again.',
    );
  });
});

describe('(US 11.0.3) list open work orders', () => {
  it('(US 11.0.3) lists open work orders with the caller running entry and completed minutes', async () => {
    queue('work_orders', 'select', {
      data: [orderRow(), orderRow({ id: 6, title: 'Clear the trail', sites_pa: { namesite: 'Bunchberry' } })],
    });
    queue('work_order_time_entries', 'select', {
      data: [
        entryRow({ id: 30, clocked_in_at: '2026-11-05T17:00:00.000Z', clocked_out_at: '2026-11-05T18:30:00.000Z' }),
        entryRow({ id: 31 }),
      ],
    });

    const list = await listOpenWorkOrders(steward);

    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({
      id: 5,
      siteSlug: 'Riverlot 56',
      title: 'Replace the gate sign',
      runningEntry: { id: 31, minutes: null },
      totalMinutes: 90,
    });
    expect(list[1]).toMatchObject({ id: 6, siteSlug: 'Bunchberry', runningEntry: null, totalMinutes: 0 });
    expect(opsOf('work_orders', 'select')[0].steps).toEqual(expect.arrayContaining([['eq', ['status', 'open']]]));
    expect(opsOf('work_order_time_entries', 'select')[0].steps).toEqual(
      expect.arrayContaining([
        ['eq', ['user_id', 'u1']],
        ['in', ['work_order_id', [5, 6]]],
      ]),
    );
  });

  it('(US 11.0.4 AT1) sends only names for other people and keeps the report in the caller own assignment', async () => {
    queue('work_orders', 'select', { data: [orderRow()] });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: [{ work_order_id: 5 }] });
    queue('work_order_assignments', 'select', {
      data: [
        assignmentRow(),
        assignmentRow({
          id: 42,
          person_id: 12,
          assigned_by: 'a1',
          report_note: 'The other person private note',
          photo_path: 'u2/other.jpg',
          people: { member_no: 'M-2', display_name: 'Sam Other' },
        }),
      ],
    });
    queue('work_order_time_entries', 'select', { data: [] });
    signed.fn.mockResolvedValue({ data: [{ path: 'u1/mine.jpg', signedUrl: 'https://signed/mine' }], error: null });

    const list = await listOpenWorkOrders(steward);

    expect(list[0].assignments).toEqual([
      { personId: 9, displayName: 'Pat Steward' },
      { personId: 12, displayName: 'Sam Other' },
    ]);
    expect(list[0].myAssignment).toMatchObject({
      personId: 9,
      reportNote: 'Gate fixed.',
      photoUrl: 'https://signed/mine',
    });
    expect(JSON.stringify(list[0].assignments)).not.toContain('private note');
    expect(JSON.stringify(list[0].assignments)).not.toContain('u2/other.jpg');
    // Only the caller's own photo is signed.
    expect(signed.fn).toHaveBeenCalledWith(['u1/mine.jpg'], 3600);
  });

  it('(US 11.0.4 AT3) keeps clock-out visible after an admin removes the caller assignment', async () => {
    queue('work_orders', 'select', { data: [orderRow({ id: 6, audience: 'assigned' })] });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: [] });
    queue('work_order_time_entries', 'select', { data: [entryRow({ work_order_id: 6 })] });

    const list = await listOpenWorkOrders(steward);

    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      id: 6,
      myAssignment: null,
      runningEntry: { id: 31, workOrderId: 6, clockedOutAt: null },
    });
  });

  it('(US 11.0.3) skips the entry read when there is no open order', async () => {
    queue('work_orders', 'select', { data: [] });
    expect(await listOpenWorkOrders(admin)).toEqual([]);
    expect(opsOf('work_order_time_entries', 'select')).toHaveLength(0);
  });

  it('(#678) includes an assigned order on the next page and bounds all related filters', async () => {
    const orders = Array.from({ length: 1001 }, (_, index) =>
      orderRow({ id: 1001 - index, audience: index === 1000 ? 'assigned' : 'everyone' }),
    );
    queue('work_orders', 'select', { data: orders.slice(0, 1000) }, { data: orders.slice(1000) });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', ...Array.from({ length: 11 }, (_, batch) => ({
      data: batch === 10 ? [{ work_order_id: 1 }] : [],
    })));

    const list = await listOpenWorkOrders(steward);

    expect(list.map((order) => order.id)).toEqual(orders.map((order) => order.id));
    expect(opsOf('work_orders', 'select')[1].steps).toEqual(expect.arrayContaining([
      ['is', ['sites_pa.archived_at', null]], ['eq', ['status', 'open']],
      ['order', ['id', { ascending: false }]], ['range', [1000, 1999]],
    ]));
    const related = [
      ...opsOf('work_order_assignments', 'select'),
      ...opsOf('work_order_time_entries', 'select'),
      ...opsOf('site_conditions', 'select'),
    ];
    expect(related).toHaveLength(44);
    for (const { steps } of related) {
      const filter = steps.find(([method]) => method === 'in');
      expect((filter?.[1][1] as number[]).length).toBeLessThanOrEqual(100);
    }
  });

  it('(US 11.0.3 AT1) includes completed minutes after the first 1000 entries', async () => {
    const fullPage = Array.from({ length: 1000 }, (_, index) => entryRow({
      id: index + 32,
      clocked_out_at: '2026-11-06T17:16:00.000Z',
    }));
    queue('work_orders', 'select', { data: [orderRow()] });
    queue('work_order_time_entries', 'select',
      { data: fullPage },
      { data: [entryRow({ clocked_out_at: '2026-11-06T17:16:00.000Z' })] },
    );

    const list = await listOpenWorkOrders(steward);

    expect(list[0].totalMinutes).toBe(1001);
    const reads = opsOf('work_order_time_entries', 'select');
    expect(reads).toHaveLength(2);
    expect(reads[0].steps).toContainEqual(['range', [0, 999]]);
    expect(reads[1].steps).toContainEqual(['range', [1000, 1999]]);
    for (const read of reads) {
      expect(read.steps).toContainEqual(['eq', ['user_id', 'u1']]);
      expect(read.steps).toContainEqual(['in', ['work_order_id', [5]]]);
    }
  });

  it('(US 11.0.3 AT3) finds an older running entry after the first 1000 entries', async () => {
    queue('work_orders', 'select', { data: [orderRow(), orderRow({ id: 6 })] });
    queue('work_order_time_entries', 'select',
      { data: Array.from({ length: 1000 }, (_, index) => entryRow({ id: index + 32, clocked_out_at: OUT })) },
      { data: [entryRow({ work_order_id: 6, clocked_in_at: '2026-11-05T17:15:00.000Z' })] },
    );

    const list = await listOpenWorkOrders(steward);

    expect(list[0].totalMinutes).toBe(90_000);
    expect(list[1].runningEntry).toMatchObject({ id: 31, workOrderId: 6, clockedOutAt: null });
    expect(opsOf('work_order_time_entries', 'select')).toHaveLength(2);
  });

  it('(US 11.0.3 AT1) refuses a partial total when a later entry page fails to load', async () => {
    queue('work_orders', 'select', { data: [orderRow()] });
    queue('work_order_time_entries', 'select',
      { data: Array.from({ length: 1000 }, (_, index) => entryRow({ id: index + 32, clocked_out_at: OUT })) },
      { data: null, error: { message: 'The next page did not load.' } },
    );

    await expect(listOpenWorkOrders(steward)).rejects.toThrow('The next page did not load.');
  });
});
