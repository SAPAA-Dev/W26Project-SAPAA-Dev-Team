/** @jest-environment node */
import { opsOf, queue, queueRpc, resetFake, rpcCalls, signed } from '@/__mocks__/fakeDb';

const mockGetUser = jest.fn();
const mockSignedUrl = jest.fn();
jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: mockGetUser } }),
}));
jest.mock('@/lib/api/v1/server/db', () => ({
  db: () => {
    const fake = jest.requireActual('@/__mocks__/fakeDb');
    return {
      ...fake.fakeDb(),
      storage: { from: () => ({ createSignedUrl: mockSignedUrl, createSignedUrls: fake.signed.fn }) },
    };
  },
}));
jest.mock('@/lib/api/v1/server/sites', () => ({ findSite: async () => ({ id: 7, namesite: 'Riverlot 56' }) }));

import { POST as postCondition } from '@/app/api/v1/sites/[slug]/conditions/route';
import { POST as postReport } from '@/app/api/v1/work-orders/[id]/report-done/route';
import { POST as postWorkOrder } from '@/app/api/v1/org/work-orders/route';
import { edmontonToday } from '@/lib/dates';

const photoPath = 'u1/0b9b3e0e-5a3c-4c53-9c1f-3f6b2a1d7e10.jpg';
const reuseMessage = 'This photo belongs to a deleted site. Upload a new photo.';
const conflictMessage = 'The site is being changed. Reload and try again.';
const request = (url: string, body: unknown) => new Request(`http://localhost${url}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});

beforeEach(() => {
  resetFake();
  mockGetUser.mockResolvedValue({
    data: { user: { id: 'u1', app_metadata: { role: 'steward', authenticated: true } } }, error: null,
  });
  mockSignedUrl.mockResolvedValue({ data: { signedUrl: 'https://signed/photo' }, error: null });
  signed.fn.mockResolvedValue({ data: [{ path: photoPath, signedUrl: 'https://signed/photo' }], error: null });
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe.each(['condition', 'completion report'] as const)('%s photo write (US 2.0.4)', (writer) => {
  const send = (error: { code: string; message: string } | null) => {
    if (writer === 'condition') {
      queue('site_conditions', 'insert', {
        data: error ? null : { id: 1, category: 'other', status: 'reported', latitude: 53, longitude: -113,
          photo_path: photoPath, observed_at: '2026-11-20T00:00:00Z' }, error,
      });
      return postCondition(request('/api/v1/sites/Riverlot%2056/conditions', {
        category: 'other', latitude: 53, longitude: -113, photoPath,
      }), { params: Promise.resolve({ slug: 'Riverlot 56' }) });
    }
    queue('work_orders', 'select', { data: { id: 5, status: 'open' } });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: { id: 41, status: 'assigned' } });
    queue('work_order_assignments', 'update', { data: error ? null : { id: 41 }, error });
    return postReport(request('/api/v1/work-orders/5/report-done', { photoPath }),
      { params: Promise.resolve({ id: '5' }) });
  };

  it('returns 400 with the photo reuse guidance (2.0.4 AT4)', async () => {
    const response = await send({ code: '23514', message: reuseMessage });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: reuseMessage });
  });

  it('returns a retryable conflict when a site lock is held (2.0.4 AT4)', async () => {
    const response = await send({ code: 'PT409', message: conflictMessage });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: conflictMessage });
  });

  it('keeps unrelated check violations as server errors (2.0.4 AT4)', async () => {
    const response = await send({ code: '23514', message: 'Another constraint failed' });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Something went wrong.' });
  });

  it('still saves a valid photo write (2.0.4 AT3)', async () => {
    const response = await send(null);
    expect(response.status).toBe(200);
    expect(opsOf(writer === 'condition' ? 'site_conditions' : 'work_order_assignments',
      writer === 'condition' ? 'insert' : 'update')).toHaveLength(1);
  });
});


describe('condition linking during work order creation (US 2.0.4)', () => {
  const postWithConditions = (conditionIds: number[]) => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', app_metadata: { role: 'admin', authenticated: true } } }, error: null,
    });
    queue('site_conditions', 'select', {
      data: conditionIds.map((id) => ({
        id, site_id: 7, status: 'reviewed', work_order_id: null,
      })),
    });
    return postWorkOrder(request('/api/v1/org/work-orders', {
      siteSlug: 'Riverlot 56', title: 'Repair the sign', targetDate: edmontonToday(), conditionIds,
    }), undefined);
  };

  it.each([
    ['PT409', conflictMessage, 409, conflictMessage],
    ['23514', 'Another constraint failed', 500, 'Something went wrong.'],
    ['23514', reuseMessage, 400, reuseMessage],
  ])('(#682) returns the correct API error for %s with no cleanup writes (2.0.4 AT4)', async (code, message, status, expected) => {
    queueRpc('create_work_order', { data: null, error: { code, message } });
    const response = await postWithConditions([11]);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: expected });
    expect(rpcCalls.map(({ name }) => name)).toEqual(['create_work_order']);
    expect(opsOf('work_orders', 'delete')).toHaveLength(0);
    expect(opsOf('site_conditions', 'update')).toHaveLength(0);
  });
});
