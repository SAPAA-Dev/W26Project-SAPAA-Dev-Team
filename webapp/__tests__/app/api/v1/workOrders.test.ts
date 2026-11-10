/** @jest-environment node */
import { calls, fakeDb, opsOf, queue, resetFake } from '@/__mocks__/fakeDb';

const mockFindSite = jest.fn();
jest.mock('@/lib/api/v1/server/db', () => ({
  db: () => jest.requireActual('@/__mocks__/fakeDb').fakeDb(),
  fetchAll: async (page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>) => {
    const rows: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await page(from, from + 999);
      if (error) throw new Error(error.message);
      const chunk = (data ?? []) as unknown[];
      rows.push(...chunk);
      if (chunk.length < 1000) return rows;
    }
  },
}));
jest.mock('@/lib/api/v1/server/sites', () => ({ findSite: (...a: unknown[]) => mockFindSite(...a) }));

import { HttpError, type Caller } from '@/lib/api/v1/server/auth';
import { createWorkOrder, listWorkOrders } from '@/lib/api/v1/server/workOrders';

void fakeDb;
const admin: Caller = { userId: 'a1', email: 'a@x.ca', isAdmin: true };
const steward: Caller = { userId: 'u1', email: 's@x.ca', isAdmin: false };

const orderRow = (over: Record<string, unknown> = {}) => ({
  id: 5,
  site_id: 7,
  asset_id: 3,
  kind: 'repair',
  title: 'Replace the gate sign',
  location_note: 'North gate',
  target_date: '2026-11-20',
  estimated_hours: '4.50',
  skills_needed: ['carpentry'],
  status: 'open',
  created_at: '2026-11-02T00:00:00Z',
  sites_pa: { namesite: 'Riverlot 56' },
  ...over,
});
const valid = {
  siteSlug: 'Riverlot 56',
  title: 'Replace the gate sign',
  locationNote: 'North gate',
  assetId: 3,
  targetDate: '2026-11-20',
  estimatedHours: 4.5,
  skillsNeeded: [' carpentry ', 'ladder'],
};
const condition = (id: number, over: Record<string, unknown> = {}) => ({ id, site_id: 7, status: 'reported', work_order_id: null, ...over });

const status = async (p: Promise<unknown>) => {
  try {
    await p;
    return 200;
  } catch (e) {
    return e instanceof HttpError ? e.status : 500;
  }
};
const message = async (p: Promise<unknown>) => (await p.then(() => '', (e: Error) => e.message));

beforeEach(() => {
  resetFake();
  jest.useFakeTimers().setSystemTime(new Date('2026-11-02T18:00:00Z')); // noon in Edmonton
  mockFindSite.mockReset().mockResolvedValue({ id: 7, namesite: 'Riverlot 56' });
});
afterEach(() => jest.useRealTimers());

describe('(US 10.0.4) who may use work orders', () => {
  it('refuses a non-admin before reading anything', async () => {
    expect(await status(listWorkOrders(steward, new Request('http://x/api')))).toBe(403);
    expect(await status(createWorkOrder(steward, valid))).toBe(403);
    expect(calls).toHaveLength(0);
  });
});

describe('(US 10.0.4) save a work order', () => {
  it('(US 10.0.4) saves what to do, where, target date, hours and skills for a site and asset (AT1)', async () => {
    queue('site_assets', 'select', { data: { id: 3 } });
    queue('work_orders', 'insert', { data: orderRow() });
    const out = await createWorkOrder(admin, valid);

    const insert = opsOf('work_orders', 'insert')[0].steps.find(([m]) => m === 'insert')![1][0];
    expect(insert).toEqual({
      site_id: 7,
      asset_id: 3,
      kind: 'repair',
      title: 'Replace the gate sign',
      location_note: 'North gate',
      target_date: '2026-11-20',
      estimated_hours: 4.5,
      skills_needed: ['carpentry', 'ladder'],
      created_by: 'a1',
    });
    expect(out).toMatchObject({
      id: 5,
      siteSlug: 'Riverlot 56',
      assetId: 3,
      title: 'Replace the gate sign',
      locationNote: 'North gate',
      targetDate: '2026-11-20',
      estimatedHours: 4.5,
      skillsNeeded: ['carpentry'],
      status: 'open',
      conditionIds: [],
    });
    expect(opsOf('site_conditions', 'update')).toHaveLength(0);
  });

  it('(US 10.0.4) refuses a target date in the past and saves nothing (AT3)', async () => {
    // 2026-11-02 18:00 UTC is still 2 Nov in Edmonton: yesterday is refused, today is fine.
    await expect(createWorkOrder(admin, { ...valid, targetDate: '2026-11-01' })).rejects.toMatchObject({
      status: 400,
      message: 'The target date is in the past.',
    });
    expect(opsOf('work_orders', 'insert')).toHaveLength(0);

    queue('site_assets', 'select', { data: { id: 3 } });
    queue('work_orders', 'insert', { data: orderRow({ target_date: '2026-11-02' }) });
    expect((await createWorkOrder(admin, { ...valid, targetDate: '2026-11-02' })).targetDate).toBe('2026-11-02');
  });

  it('(US 10.0.4) measures "today" in Edmonton, not in UTC (AT3)', async () => {
    jest.setSystemTime(new Date('2026-11-03T03:00:00Z')); // 8 pm on 2 Nov in Edmonton, already 3 Nov in UTC
    queue('work_orders', 'insert', { data: orderRow({ target_date: '2026-11-02' }) });
    expect(await status(createWorkOrder(admin, { ...valid, assetId: null, targetDate: '2026-11-02' }))).toBe(200);
  });

  it('(US 10.0.4) requires a target date for a repair but not for a standing order (AT1)', async () => {
    expect(await message(createWorkOrder(admin, { ...valid, targetDate: null }))).toBe('A repair order needs a target date.');
    queue('work_orders', 'insert', { data: orderRow({ kind: 'standing', target_date: null }) });
    expect(await status(createWorkOrder(admin, { siteSlug: 'Riverlot 56', title: 'Inspect', kind: 'standing' }))).toBe(200);
  });

  it('(US 10.0.4) rejects bad input with 400 before inserting (AT1)', async () => {
    const base = { ...valid, assetId: null };
    for (const patch of [
      { title: '  ' },
      { title: 5 },
      { kind: 'party' },
      { targetDate: '20/11/2026' },
      { targetDate: '2026-02-30' },
      { estimatedHours: -1 },
      { estimatedHours: '4' },
      { skillsNeeded: 'saw' },
      { skillsNeeded: [''] },
      { skillsNeeded: ['x'.repeat(51)] },
      { skillsNeeded: Array.from({ length: 21 }, (_, i) => `s${i}`) },
      { conditionIds: ['1'] },
      { siteSlug: '' },
    ]) {
      expect(await status(createWorkOrder(admin, { ...base, ...patch }))).toBe(400);
    }
    expect(await status(createWorkOrder(admin, null))).toBe(400);
    expect(opsOf('work_orders', 'insert')).toHaveLength(0);
  });

  it('(US 10.0.4) refuses an asset that is not at the site (AT1)', async () => {
    queue('site_assets', 'select', { data: null });
    expect(await message(createWorkOrder(admin, valid))).toBe('That asset does not belong to the site.');
    expect(opsOf('work_orders', 'insert')).toHaveLength(0);
  });

  it('(US 10.0.4) answers 404 for an unknown site (AT1)', async () => {
    mockFindSite.mockRejectedValue(new HttpError(404, 'Site not found.'));
    expect(await status(createWorkOrder(admin, valid))).toBe(404);
  });
});

describe('(US 10.0.4) link conditions', () => {
  const withConditions = { ...valid, assetId: null, conditionIds: [11, 12, 11] };

  it('(US 10.0.4) links reported conditions: the order lists them and they become In work order (AT2)', async () => {
    queue('site_conditions', 'select', { data: [condition(11), condition(12, { status: 'reviewed' })] });
    queue('work_orders', 'insert', { data: orderRow({ asset_id: null }) });
    queue('site_conditions', 'update', { data: [{ id: 11 }, { id: 12 }] });
    const out = await createWorkOrder(admin, withConditions);

    expect(out.conditionIds).toEqual([11, 12]);
    const [link] = opsOf('site_conditions', 'update');
    expect(link.steps).toEqual(
      expect.arrayContaining([
        ['update', [{ work_order_id: 5, status: 'in_work_order' }]],
        ['in', ['id', [11, 12]]],
      ]),
    );
    expect(opsOf('work_orders', 'delete')).toHaveLength(0);
  });

  it('(US 10.0.4) refuses a condition of another site, a resolved one, a linked one or a missing one (AT2)', async () => {
    for (const rows of [
      [condition(11), condition(12, { site_id: 99 })],
      [condition(11), condition(12, { status: 'resolved' })],
      [condition(11), condition(12, { work_order_id: 2 })],
      [condition(11)],
    ]) {
      queue('site_conditions', 'select', { data: rows });
      expect(await status(createWorkOrder(admin, withConditions))).toBe(400);
    }
    expect(opsOf('work_orders', 'insert')).toHaveLength(0);
  });

  it('(US 10.0.5) says why a condition cannot join the order (AT3)', async () => {
    const reason = async (rows: unknown[]) => {
      queue('site_conditions', 'select', { data: rows });
      try {
        await createWorkOrder(admin, withConditions);
      } catch (e) {
        return (e as Error).message;
      }
      return '';
    };
    expect(await reason([condition(11), condition(12, { site_id: 99 })])).toBe(
      'Condition #12 is at another site. One work order covers one site, so make one order per site.',
    );
    expect(await reason([condition(11), condition(12, { status: 'resolved' })])).toBe('Condition #12 is already resolved.');
    expect(await reason([condition(11), condition(12, { work_order_id: 2 })])).toBe('Condition #12 is already in work order #2.');
    expect(await reason([condition(11)])).toBe('Condition #12 was not found.');
    expect(opsOf('work_orders', 'insert')).toHaveLength(0);
  });

  it('(US 10.0.4) deletes the new order and fails when the conditions cannot be updated (AT2)', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    queue('site_conditions', 'select', { data: [condition(11), condition(12)] });
    queue('work_orders', 'insert', { data: orderRow({ asset_id: null }) });
    queue('site_conditions', 'update', { data: null, error: { message: 'boom' } });
    expect(await status(createWorkOrder(admin, withConditions))).toBe(500);
    expect(opsOf('work_orders', 'delete')[0].steps).toEqual(expect.arrayContaining([['eq', ['id', 5]]]));
  });

  it('(US 10.0.4) deletes the order and restores statuses when a condition was taken meanwhile (AT2)', async () => {
    queue('site_conditions', 'select', { data: [condition(11, { status: 'reviewed' }), condition(12)] });
    queue('work_orders', 'insert', { data: orderRow({ asset_id: null }) });
    queue('site_conditions', 'update', { data: [{ id: 11 }] }); // 12 was linked by someone else
    expect(await status(createWorkOrder(admin, withConditions))).toBe(409);
    expect(opsOf('work_orders', 'delete')).toHaveLength(1);
    const restore = opsOf('site_conditions', 'update')[1];
    expect(restore.steps).toEqual(expect.arrayContaining([['update', [{ status: 'reviewed' }]], ['eq', ['id', 11]]]));
  });
});

describe('(US 10.0.4) list work orders', () => {
  it('lists orders with the ids of their linked conditions, for one site if asked', async () => {
    queue('work_orders', 'select', { data: [orderRow(), orderRow({ id: 6 })] });
    queue('site_conditions', 'select', { data: [{ id: 11, work_order_id: 5 }, { id: 12, work_order_id: 5 }] });
    const list = await listWorkOrders(admin, new Request('http://x/api/v1/org/work-orders?site=Riverlot%2056'));

    expect(list.map((o) => [o.id, o.conditionIds])).toEqual([[5, [11, 12]], [6, []]]);
    expect(opsOf('work_orders', 'select')[0].steps).toEqual(expect.arrayContaining([['eq', ['site_id', 7]]]));
  });

  it('skips the condition read when there are no orders', async () => {
    queue('work_orders', 'select', { data: [] });
    expect(await listWorkOrders(admin, new Request('http://x/api'))).toEqual([]);
    expect(opsOf('site_conditions', 'select')).toHaveLength(0);
  });
});

describe('(US 10.0.1) standing inspection orders', () => {
  const standing = { siteSlug: 'Riverlot 56', title: 'Trail inspection', kind: 'standing' as const };

  it('(US 10.0.1) creates a standing inspection order with no target date for a site (AT1)', async () => {
    queue('work_orders', 'insert', {
      data: orderRow({ kind: 'standing', target_date: null, asset_id: null, estimated_hours: null, skills_needed: [] }),
    });
    const out = await createWorkOrder(admin, standing);

    const insert = opsOf('work_orders', 'insert')[0].steps.find(([m]) => m === 'insert')![1][0];
    expect(insert).toEqual({
      site_id: 7,
      asset_id: null,
      kind: 'standing',
      title: 'Trail inspection',
      location_note: '',
      target_date: null,
      estimated_hours: null,
      skills_needed: [],
      created_by: 'a1',
    });
    expect(out).toMatchObject({ kind: 'standing', targetDate: null, status: 'open', inspectionVisits: [] });
  });

  it('(US 10.0.1) refuses a standing order with no title (AT1)', async () => {
    expect(await message(createWorkOrder(admin, { ...standing, title: '  ' }))).toBe('The what to do is required.');
    expect(opsOf('work_orders', 'insert')).toHaveLength(0);
  });

  it('(US 10.0.1) refuses a target date, asset, hours, skills or linked conditions on a standing order (AT1)', async () => {
    for (const extra of [
      { targetDate: '2026-12-01' },
      { estimatedHours: 4 },
      { skillsNeeded: ['saw'] },
      { assetId: 3 },
      { conditionIds: [11] },
    ]) {
      expect(await message(createWorkOrder(admin, { ...standing, ...extra }))).toBe(
        'A standing inspection order has no target date, asset, hours, skills or linked conditions.',
      );
    }
    expect(opsOf('work_orders', 'insert')).toHaveLength(0);
  });

  it('(US 10.0.1) lists two visits on different days on the open standing order (AT2)', async () => {
    queue('work_orders', 'select', { data: [orderRow({ id: 5, kind: 'standing', target_date: null })] });
    queue('site_conditions', 'select', { data: [] }); // conditions linked through work_order_id
    queue('site_conditions', 'select', {
      data: [
        { id: 31, inspection_order_id: 5, observed_at: '2026-11-02T18:00:00Z', category: 'missing_sign' },
        { id: 30, inspection_order_id: 5, observed_at: '2026-11-01T18:00:00Z', category: 'fallen_tree' },
        { id: 32, inspection_order_id: 6, observed_at: '2026-11-02T18:00:00Z', category: 'litter' },
      ],
    });

    const [order] = await listWorkOrders(admin, new Request('http://x/api'));

    expect(order.status).toBe('open');
    expect(order.inspectionVisits).toEqual([
      { id: 31, observedAt: '2026-11-02T18:00:00Z', category: 'missing_sign' },
      { id: 30, observedAt: '2026-11-01T18:00:00Z', category: 'fallen_tree' },
    ]);
    expect(order.inspectionVisits.map((visit) => visit.id)).not.toContain(32);
    // The visit read asks for the newest first, and logging a visit never moves the order.
    expect(opsOf('site_conditions', 'select')[1].steps).toEqual(
      expect.arrayContaining([
        ['in', ['inspection_order_id', [5]]],
        ['order', ['observed_at', { ascending: false }]],
        ['order', ['id', { ascending: false }]],
      ]),
    );
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
  });

  it('(US 10.0.1) does not add inspection visits to a repair order (AT2)', async () => {
    queue('work_orders', 'select', { data: [orderRow()] });
    queue('site_conditions', 'select', { data: [{ id: 11, work_order_id: 5 }] });

    const [order] = await listWorkOrders(admin, new Request('http://x/api'));

    expect(order.conditionIds).toEqual([11]);
    expect(order.inspectionVisits).toEqual([]);
    expect(opsOf('site_conditions', 'select')).toHaveLength(1);
  });

  it('(US 10.0.1) refuses a standing order with no site and inserts nothing (AT3)', async () => {
    expect(await message(createWorkOrder(admin, { title: 'Trail inspection', kind: 'standing' }))).toBe('Choose a site.');
    expect(opsOf('work_orders', 'insert')).toHaveLength(0);
  });
});
