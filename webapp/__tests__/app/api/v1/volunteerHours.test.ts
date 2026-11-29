/** @jest-environment node */
import { calls, opsOf, queue, resetFake } from '@/__mocks__/fakeDb';

jest.mock('@/lib/api/v1/server/db', () => ({
  ...jest.requireActual('@/lib/api/v1/server/db'),
  db: () => jest.requireActual('@/__mocks__/fakeDb').fakeDb(),
}));
jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn() }));

import { GET } from '@/app/api/v1/org/volunteer-hours/route';
import { HttpError, type Caller } from '@/lib/api/v1/server/auth';
import { volunteerHours } from '@/lib/api/v1/server/volunteerHours';
import { createClient } from '@/utils/supabase/server';

const admin: Caller = { userId: 'admin', email: 'admin@example.com', isAdmin: true };
const steward: Caller = { userId: 'steward', email: 'steward@example.com', isAdmin: false };
const request = (start: string, end: string) => new Request(`http://localhost/api/v1/org/volunteer-hours?start=${start}&end=${end}`);

const entry = (over: Record<string, unknown> = {}) => ({
  work_order_id: 5,
  user_id: 'u1',
  clocked_in_at: '2026-11-06T16:00:00.000Z',
  clocked_out_at: '2026-11-06T17:30:00.000Z',
  work_orders: { title: 'Replace gate sign', sites_pa: { namesite: 'Riverlot 56' } },
  ...over,
});

const status = async (promise: Promise<unknown>) => {
  try { await promise; return 200; } catch (error) { return error instanceof HttpError ? error.status : 500; }
};

const edmontonTime = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Edmonton', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

function expectClockInRange(firstDay: string, followingDay: string) {
  const { steps } = opsOf('work_order_time_entries', 'select').at(-1)!;
  const limits = steps.filter(([operation]) => ['gt', 'gte', 'lt', 'lte'].includes(operation));
  expect(limits.map(([operation, [column]]) => [operation, column])).toEqual([
    ['gte', 'clocked_in_at'], ['lt', 'clocked_in_at'],
  ]);
  for (const [index, localDate] of [firstDay, followingDay].entries()) {
    const boundary = limits[index][1][1];
    expect(typeof boundary).toBe('string');
    const parts = Object.fromEntries(edmontonTime.formatToParts(new Date(boundary as string))
      .map(({ type, value }) => [type, value]));
    const [year, month, day] = localDate.split('-');
    expect(parts).toMatchObject({ year, month, day, hour: '00', minute: '00', second: '00' });
  }
  expect(steps).toContainEqual(['order', ['id', { ascending: true }]]);
}

beforeEach(() => resetFake());

describe('volunteer hours report (US 13.0.1)', () => {
  it('(13.0.1 AT1) totals one volunteer’s shifts on two work orders separately', async () => {
    queue('work_order_time_entries', 'select', { data: [
      entry(),
      entry({
        work_order_id: 6,
        clocked_in_at: '2026-11-06T18:00:00.000Z',
        clocked_out_at: '2026-11-06T18:30:00.000Z',
        work_orders: { title: 'Clear trail', sites_pa: { namesite: 'Riverside' } },
      }),
    ] });
    queue('person_logins', 'select', { data: [
      { auth_user_id: 'u1', person_id: 7, people: { display_name: 'Jamie Rivera' } },
    ] });

    await expect(volunteerHours(admin, request('2026-11-01', '2026-11-07'))).resolves.toEqual({
      startDate: '2026-11-01', endDate: '2026-11-07', totalMinutes: 120,
      completed: [
        { userId: 'u1', personName: 'Jamie Rivera', workOrderId: 5, workOrderTitle: 'Replace gate sign', siteName: 'Riverlot 56', minutes: 90 },
        { userId: 'u1', personName: 'Jamie Rivera', workOrderId: 6, workOrderTitle: 'Clear trail', siteName: 'Riverside', minutes: 30 },
      ],
      running: [],
    });
    expectClockInRange('2026-11-01', '2026-11-08');
  });

  it('(13.0.1 AT1) adds repeated shifts and keeps other volunteers on the same order separate', async () => {
    queue('work_order_time_entries', 'select', { data: [
      entry(),
      entry({ user_id: 'u2', clocked_out_at: '2026-11-06T16:15:00.000Z' }),
      entry({ clocked_in_at: '2026-11-06T18:00:00.000Z', clocked_out_at: '2026-11-06T18:30:00.000Z' }),
    ] });
    queue('person_logins', 'select', { data: [{ auth_user_id: 'u1', person_id: 7, people: { display_name: 'Jamie Rivera' } }] });
    const report = await volunteerHours(admin, request('2026-11-06', '2026-11-06'));
    expect(report.totalMinutes).toBe(135);
    expect(report.completed).toEqual([
      expect.objectContaining({ userId: 'u1', workOrderId: 5, minutes: 120 }),
      expect.objectContaining({ userId: 'u2', personName: 'Unknown volunteer', workOrderId: 5, minutes: 15 }),
    ]);
  });

  it('(13.0.1 AT1) counts a shift that crosses midnight only on its clock-in day', async () => {
    queue('work_order_time_entries', 'select', { data: [entry({
      clocked_in_at: '2026-03-09T05:30:00.000Z',
      clocked_out_at: '2026-03-09T07:00:00.000Z',
    })] }, { data: [] });

    const report = await volunteerHours(admin, request('2026-03-08', '2026-03-08'));

    expect(report.totalMinutes).toBe(90);
    expect(report.completed).toEqual([expect.objectContaining({ minutes: 90 })]);
    expectClockInRange('2026-03-08', '2026-03-09');

    await volunteerHours(admin, request('2026-03-09', '2026-03-09'));
    expectClockInRange('2026-03-09', '2026-03-10');
  });

  it('(13.0.1 AT1, #676) groups two merged logins by person and work order', async () => {
    queue('work_order_time_entries', 'select', { data: [
      entry(),
      entry({ user_id: 'u2', clocked_in_at: '2026-11-06T18:00:00Z', clocked_out_at: '2026-11-06T18:30:00Z' }),
      entry({ user_id: 'u3', clocked_in_at: '2026-11-06T19:00:00Z', clocked_out_at: '2026-11-06T19:15:00Z' }),
    ] });
    queue('person_logins', 'select', { data: [
      { auth_user_id: 'u1', person_id: 7, people: { display_name: 'Jamie Rivera' } },
      { auth_user_id: 'u2', person_id: 7, people: { display_name: 'Jamie Rivera' } },
      { auth_user_id: 'u3', person_id: 8, people: { display_name: 'Jamie Rivera' } },
    ] });

    const report = await volunteerHours(admin, request('2026-11-06', '2026-11-06'));

    expect(report.totalMinutes).toBe(135);
    expect(report.completed).toEqual([
      expect.objectContaining({ userId: 'u1', personName: 'Jamie Rivera', workOrderId: 5, minutes: 120 }),
      expect.objectContaining({ userId: 'u3', personName: 'Jamie Rivera', workOrderId: 5, minutes: 15 }),
    ]);
  });

  it('(13.0.1 AT2) lists a running clock beside completed work without changing the total', async () => {
    queue('work_order_time_entries', 'select', { data: [
      entry(),
      entry({ clocked_in_at: '2026-11-06T18:00:00.000Z', clocked_out_at: null }),
    ] });
    queue('person_logins', 'select', { data: [{ auth_user_id: 'u1', person_id: 7, people: { display_name: 'Jamie Rivera' } }] });

    const report = await volunteerHours(admin, request('2026-11-01', '2026-11-07'), new Date('2026-11-06T18:15:00.000Z'));

    expect(report.totalMinutes).toBe(90);
    expect(report.completed).toEqual([expect.objectContaining({ minutes: 90 })]);
    expect(report.running).toEqual([{
      userId: 'u1', personName: 'Jamie Rivera', workOrderId: 5, workOrderTitle: 'Replace gate sign',
      siteName: 'Riverlot 56', clockedInAt: '2026-11-06T18:00:00.000Z', elapsedMinutes: 15,
    }]);
  });

  it('(13.0.1 AT1, AT2) returns no completed or running time when the range has no entries', async () => {
    queue('work_order_time_entries', 'select', { data: [] });

    await expect(volunteerHours(admin, request('2026-11-01', '2026-11-07'))).resolves.toEqual({
      startDate: '2026-11-01', endDate: '2026-11-07', totalMinutes: 0, completed: [], running: [],
    });
  });

  it('(13.0.1 AT2 failure) returns an error when the time entries cannot be read', async () => {
    jest.mocked(createClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: {
        id: admin.userId, app_metadata: { authenticated: true, role: 'admin' },
      } }, error: null }) },
    } as unknown as Awaited<ReturnType<typeof createClient>>);
    queue('work_order_time_entries', 'select', { error: { message: 'Time entry read failed' } });
    const logError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const response = await GET(request('2026-11-01', '2026-11-07'), undefined);
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: 'Something went wrong.' });
    } finally {
      logError.mockRestore();
    }
  });

  it('(13.0.1 AT3) refuses a date range whose end is before its start', async () => {
    expect(await status(volunteerHours(admin, request('2026-11-07', '2026-11-01')))).toBe(400);
    expect(calls).toEqual([]);
  });

  it('(13.0.1 AT3) accepts a single Edmonton day when the clocks change', async () => {
    await expect(volunteerHours(admin, request('2026-03-08', '2026-03-08')))
      .resolves.toMatchObject({ startDate: '2026-03-08', endDate: '2026-03-08' });
    expect(opsOf('work_order_time_entries', 'select')[0].steps).toEqual(expect.arrayContaining([
      ['gte', ['clocked_in_at', '2026-03-08T07:00:00.000Z']],
      ['lt', ['clocked_in_at', '2026-03-09T06:00:00.000Z']],
    ]));
  });

  it('(13.0.1 AT3) refuses an invalid date and a steward caller', async () => {
    expect(await status(volunteerHours(admin, request('bad', '2026-11-01')))).toBe(400);
    expect(await status(volunteerHours(admin, request('', '2026-11-01')))).toBe(400);
    expect(await status(volunteerHours(admin, request('2026-02-30', '2026-03-01')))).toBe(400);
    expect(await status(volunteerHours(steward, request('2026-11-01', '2026-11-07')))).toBe(403);
    expect(calls).toEqual([]);
  });

  it('(13.0.1 AT1) refuses the endpoint to a signed-out caller before any database read', async () => {
    jest.mocked(createClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null }, error: null }) },
    } as unknown as Awaited<ReturnType<typeof createClient>>);
    const response = await GET(request('2026-11-01', '2026-11-07'), undefined);
    expect(response.status).toBe(401);
    expect(calls).toEqual([]);
  });
});
