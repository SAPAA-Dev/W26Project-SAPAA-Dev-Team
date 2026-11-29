import type { VolunteerHoursReport } from '../types';
import { HttpError, type Caller } from './auth';
import { db, fetchAll } from './db';
import { requireAdmin } from './orgConditions';

type EntryRow = {
  work_order_id: number;
  user_id: string;
  clocked_in_at: string;
  clocked_out_at: string | null;
  work_orders: { title: string; sites_pa: { namesite: string } | null } | null;
};

type VolunteerLogin = {
  auth_user_id: string;
  person_id: number;
  people: { display_name: string } | null;
};

const dateValue = (value: string | null, name: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-') ||
      Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, `The ${name} date must be YYYY-MM-DD.`);
  }
  return value;
};

const edmontonOffset = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Edmonton',
  timeZoneName: 'longOffset',
});

function dayBoundary(date: string, followingDay = false) {
  const midnight = new Date(`${date}T00:00:00Z`);
  if (followingDay) midnight.setUTCDate(midnight.getUTCDate() + 1);
  // Edmonton changes its clocks after local midnight. Read the offset for each boundary
  // separately so a report day can include 23 or 25 hours.
  const offset = edmontonOffset.formatToParts(midnight).find(({ type }) => type === 'timeZoneName')!.value;
  const [hours = 0, minutes = 0, seconds = 0] = offset.slice(4).split(':').filter(Boolean).map(Number);
  const offsetSeconds = (hours * 3600 + minutes * 60 + seconds) * (offset[3] === '-' ? -1 : 1);
  return new Date(midnight.getTime() - offsetSeconds * 1000).toISOString();
}

function wholeMinutes(clockedInAt: string, until: number) {
  return Math.max(0, Math.round((until - Date.parse(clockedInAt)) / 60_000));
}

export async function volunteerHours(caller: Caller, request: Request, now = new Date()): Promise<VolunteerHoursReport> {
  requireAdmin(caller);
  const params = new URL(request.url).searchParams;
  const startDate = dateValue(params.get('start'), 'start');
  const endDate = dateValue(params.get('end'), 'end');
  if (startDate > endDate) throw new HttpError(400, 'The end date cannot be before the start date.');

  const startBoundary = dayBoundary(startDate);
  const endBoundary = dayBoundary(endDate, true);
  const entries = await fetchAll<EntryRow>((from, to) =>
    db().from('work_order_time_entries')
      .select('work_order_id, user_id, clocked_in_at, clocked_out_at, work_orders(title, sites_pa(namesite))')
      .gte('clocked_in_at', startBoundary)
      .lt('clocked_in_at', endBoundary)
      .order('clocked_in_at', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to),
  );
  const userIds = [...new Set(entries.map((entry) => entry.user_id))];
  const personByLogin = new Map<string, VolunteerLogin>();
  // Bound the URL length of the ID filter. A range can include more than one page of volunteers.
  for (let index = 0; index < userIds.length; index += 100) {
    const { data, error } = await db().from('person_logins')
      .select('auth_user_id, person_id, people(display_name)')
      .in('auth_user_id', userIds.slice(index, index + 100));
    if (error) throw new Error(error.message);
    for (const login of (data ?? []) as unknown as VolunteerLogin[]) personByLogin.set(login.auth_user_id, login);
  }

  const completed = new Map<string, VolunteerHoursReport['completed'][number]>();
  const running: VolunteerHoursReport['running'] = [];
  for (const entry of entries) {
    const person = personByLogin.get(entry.user_id);
    const contribution = {
      userId: entry.user_id,
      personName: person?.people?.display_name ?? 'Unknown volunteer',
      workOrderId: entry.work_order_id,
      workOrderTitle: entry.work_orders?.title ?? `Work order #${entry.work_order_id}`,
      siteName: entry.work_orders?.sites_pa?.namesite ?? null,
    };
    if (!entry.clocked_out_at) {
      running.push({
        ...contribution,
        clockedInAt: entry.clocked_in_at,
        elapsedMinutes: wholeMinutes(entry.clocked_in_at, now.getTime()),
      });
      continue;
    }
    const minutes = wholeMinutes(entry.clocked_in_at, Date.parse(entry.clocked_out_at));
    const key = `${person?.person_id ?? entry.user_id}:${entry.work_order_id}`;
    const current = completed.get(key);
    completed.set(key, { ...(current ?? contribution), minutes: (current?.minutes ?? 0) + minutes });
  }
  const completedRows = [...completed.values()];
  return { startDate, endDate, totalMinutes: completedRows.reduce((total, row) => total + row.minutes, 0), completed: completedRows, running };
}
