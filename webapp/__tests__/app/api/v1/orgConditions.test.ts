/** @jest-environment node */
import { calls, fakeDb, opsOf, queue, resetFake, signed } from '@/__mocks__/fakeDb';
import { PATCH } from '@/app/api/v1/org/conditions/[id]/route';

const mockFindSite = jest.fn();
const mockGetUser = jest.fn();
jest.mock('@/lib/api/v1/server/db', () => ({
  ...jest.requireActual('@/lib/api/v1/server/db'),
  db: () => jest.requireActual('@/__mocks__/fakeDb').fakeDb(),
}));
jest.mock('@/lib/api/v1/server/sites', () => ({ findSite: (...a: unknown[]) => mockFindSite(...a) }));
jest.mock('@/utils/supabase/server', () => ({ createClient: async () => ({ auth: { getUser: mockGetUser } }) }));

import { HttpError, type Caller } from '@/lib/api/v1/server/auth';
import { listConditions, reviewCondition } from '@/lib/api/v1/server/orgConditions';

void fakeDb;
const admin: Caller = { userId: 'a1', email: 'a@x.ca', isAdmin: true };
const steward: Caller = { userId: 'u1', email: 's@x.ca', isAdmin: false };
const req = (qs = '') => new Request(`http://localhost/api/v1/org/conditions${qs}`);
const reviewThroughRoute = (body: unknown) => PATCH(
  new Request('http://localhost/api/v1/org/conditions/1', { method: 'PATCH', body: JSON.stringify(body) }),
  { params: Promise.resolve({ id: '1' }) },
);

const row = (over: Record<string, unknown> = {}) => ({
  id: 1,
  site_id: 7,
  asset_id: null,
  category: 'fallen_tree',
  description: 'Across the trail',
  severity: null,
  status: 'reported',
  latitude: 53.5,
  longitude: -113.5,
  photo_path: 'u1/a.jpg',
  reporter_name: 'Ann',
  observed_at: '2026-10-30T12:00:00Z',
  inspection_order_id: null,
  work_order_id: null,
  sites_pa: { namesite: 'Riverlot 56' },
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

beforeEach(() => {
  resetFake();
  mockFindSite.mockReset().mockResolvedValue({ id: 7, namesite: 'Riverlot 56' });
  mockGetUser.mockReset().mockResolvedValue({ data: { user: { id: admin.userId, app_metadata: { role: 'admin', authenticated: true } } }, error: null });
  signed.fn.mockResolvedValue({ data: [{ path: 'u1/a.jpg', signedUrl: 'https://s/a.jpg' }], error: null });
});

describe('(US 10.0.3) who may review', () => {
  it('refuses a non-admin on both operations before reading anything', async () => {
    expect(await status(listConditions(steward, req()))).toBe(403);
    expect(await status(reviewCondition(steward, '1', { status: 'reviewed' }))).toBe(403);
    expect(calls).toHaveLength(0);
  });
});

describe('(US 10.0.3) filter the conditions (AT1)', () => {
  it('(#678) returns all filtered conditions across the 1000-row boundary', async () => {
    const rows = Array.from({ length: 1001 }, (_, index) => row({ id: 1001 - index, photo_path: null }));
    queue('site_conditions', 'select', { data: rows.slice(0, 1000) }, { data: rows.slice(1000) });

    const list = await listConditions(admin, req('?site=Riverlot%2056'));

    expect(list.map((condition) => condition.id)).toEqual(rows.map((condition) => condition.id));
    for (const [page, { steps }] of opsOf('site_conditions', 'select').entries()) {
      expect(steps).toContainEqual(['eq', ['site_id', 7]]);
      expect(steps.slice(-3)).toEqual([
        ['order', ['observed_at', { ascending: false }]],
        ['order', ['id', { ascending: false }]],
        ['range', [page * 1000, page * 1000 + 999]],
      ]);
    }
  });

  it('(US 10.0.3) shows the matching conditions with pin, photo and status (AT1)', async () => {
    queue('site_conditions', 'select', { data: [row(), row({ id: 2, photo_path: null, severity: 'high', status: 'reviewed' })] });
    const list = await listConditions(admin, req('?site=Riverlot%2056&severity=high&status=reviewed'));

    const steps = opsOf('site_conditions', 'select')[0].steps;
    expect(steps).toEqual(
      expect.arrayContaining([
        ['eq', ['site_id', 7]],
        ['eq', ['severity', 'high']],
        ['eq', ['status', 'reviewed']],
      ]),
    );
    expect(mockFindSite).toHaveBeenCalledWith('Riverlot 56');
    expect(list[0]).toMatchObject({ id: 1, latitude: 53.5, longitude: -113.5, photoUrl: 'https://s/a.jpg', status: 'reported', siteSlug: 'Riverlot 56' });
    expect(list[1]).toMatchObject({ id: 2, photoUrl: null, severity: 'high', status: 'reviewed' });
    expect(signed.fn).toHaveBeenCalledWith(['u1/a.jpg'], 3600);
  });

  it('(US 11.0.4 AT2) (#365 AT2) returns the signed after photo of a resolved condition', async () => {
    queue('site_conditions', 'select', {
      data: [row({ id: 3, status: 'resolved', resolved_photo_path: 'u1/after.jpg' })],
    });
    signed.fn.mockResolvedValue({ data: [{ path: 'u1/after.jpg', signedUrl: 'https://s/after' }], error: null });

    const list = await listConditions(admin, req());

    expect(list[0]).toMatchObject({ status: 'resolved', resolvedPhotoUrl: 'https://s/after' });
  });

  it('(US 10.0.3) adds no filter when none is given (AT1)', async () => {
    queue('site_conditions', 'select', { data: [] });
    expect(await listConditions(admin, req())).toEqual([]);
    expect(opsOf('site_conditions', 'select')[0].steps.some(([m]) => m === 'eq')).toBe(false);
    expect(signed.fn).not.toHaveBeenCalled();
  });

  it('(US 10.0.3 AT1, #605 F64) still filters for conditions in a work order', async () => {
    queue('site_conditions', 'select', { data: [row({ status: 'in_work_order', work_order_id: 9 })] });

    expect(await listConditions(admin, req('?status=in_work_order'))).toMatchObject([
      { status: 'in_work_order', workOrderId: 9 },
    ]);
    expect(opsOf('site_conditions', 'select')[0].steps).toContainEqual(['eq', ['status', 'in_work_order']]);
  });

  it('(US 10.0.3) answers 400 for an unknown severity or status and 404 for an unknown site (AT1)', async () => {
    expect(await status(listConditions(admin, req('?severity=urgent')))).toBe(400);
    expect(await status(listConditions(admin, req('?status=done')))).toBe(400);
    mockFindSite.mockRejectedValue(new HttpError(404, 'Site not found.'));
    expect(await status(listConditions(admin, req('?site=Nowhere')))).toBe(404);
    expect(opsOf('site_conditions', 'select')).toHaveLength(0);
  });
});

describe('(US 10.0.3) review a condition', () => {
  it('(US 10.0.3) sets the severity and moves a new condition to Reviewed (AT2)', async () => {
    queue('site_conditions', 'select', { data: { status: 'reported' } });
    queue('site_conditions', 'update', { data: row({ severity: 'high', status: 'reviewed' }) });
    const response = await reviewThroughRoute({ severity: 'high', status: 'reviewed' });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: 1, severity: 'high', status: 'reviewed' });
    const [update] = opsOf('site_conditions', 'update');
    const patch = update.steps.find(([m]) => m === 'update')![1][0];
    expect(patch).toMatchObject({ severity: 'high', status: 'reviewed', reviewed_by: 'a1' });
    expect((patch as { reviewed_at: string }).reviewed_at).toMatch(/^\d{4}-/);
    expect(update.steps).toEqual(expect.arrayContaining([['eq', ['id', 1]], ['eq', ['status', 'reported']]]));
  });

  it('(US 10.0.3 AT3, #605 F64) refuses to assign a condition through a review', async () => {
    queue('site_conditions', 'select', { data: { status: 'reviewed' } });
    queue('site_conditions', 'update', { data: row({ severity: 'high', status: 'in_work_order' }) });

    const response = await reviewThroughRoute({ severity: 'high', status: 'in_work_order' });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Link this condition to a work order to set its status to In work order.' });
    expect(calls).toHaveLength(0);
  });

  it('(US 10.0.3) refuses to move a resolved condition back to Reported and leaves it unchanged (AT3)', async () => {
    queue('site_conditions', 'select', { data: { status: 'resolved' } });
    await expect(reviewCondition(admin, '1', { status: 'reported' })).rejects.toMatchObject({
      status: 409,
      message: 'A resolved condition cannot move back to reported.',
    });
    expect(opsOf('site_conditions', 'update')).toHaveLength(0);
  });

  it('(US 10.0.3) refuses every backwards step but allows the same or a later status (AT3)', async () => {
    for (const [from, to, ok] of [
      ['reviewed', 'reported', false],
      ['in_work_order', 'reviewed', false],
      ['reviewed', 'reviewed', true],
      ['reported', 'resolved', true],
    ] as const) {
      queue('site_conditions', 'select', { data: { status: from } });
      queue('site_conditions', 'update', { data: row({ status: to }) });
      expect(await status(reviewCondition(admin, '1', { status: to }))).toBe(ok ? 200 : 409);
    }
  });

  it('(US 10.0.3) answers 409 when another admin moved the condition first (AT3)', async () => {
    queue('site_conditions', 'select', { data: { status: 'reported' } });
    queue('site_conditions', 'update', { data: null });
    expect(await status(reviewCondition(admin, '1', { status: 'reviewed' }))).toBe(409);
  });

  it('(US 10.0.3) rejects a bad id, body, severity or status with 400 and a missing condition with 404', async () => {
    for (const [id, body] of [
      ['abc', { status: 'reviewed' }],
      ['0', { status: 'reviewed' }],
      ['1', null],
      ['1', {}],
      ['1', { severity: 'urgent' }],
      ['1', { status: 'done' }],
    ] as const) {
      expect(await status(reviewCondition(admin, id, body))).toBe(400);
    }
    queue('site_conditions', 'select', { data: null });
    expect(await status(reviewCondition(admin, '9', { status: 'reviewed' }))).toBe(404);
    expect(opsOf('site_conditions', 'update')).toHaveLength(0);
  });

  it('(US 10.0.3) clears a severity with null', async () => {
    queue('site_conditions', 'select', { data: { status: 'reviewed' } });
    queue('site_conditions', 'update', { data: row({ severity: null, status: 'reviewed' }) });
    expect((await reviewCondition(admin, '1', { severity: null })).severity).toBeNull();
  });
});
