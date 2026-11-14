/** @jest-environment node */
const mockUser = jest.fn();
const mockRpc = jest.fn();
const reads = new Map<string, { data: unknown; error: { code: string; message: string } | null }>();
const queryCalls: { table: string; method: string; values: unknown[] }[] = [];

function query(table: string) {
  const builder = new Proxy({}, {
    get: (_target, method: string) => {
      if (method === 'then') {
        return (resolve: (result: unknown) => void) => {
          if (!reads.has(table)) throw new Error(`Unexpected read of ${table}`);
          resolve(reads.get(table));
        };
      }
      return (...values: unknown[]) => {
        queryCalls.push({ table, method, values });
        return builder;
      };
    },
  });
  return builder;
}

jest.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: mockUser } }),
  createServerSupabase: () => ({ from: query, rpc: mockRpc }),
}));

import { GET as getOptions, POST as schedule } from '@/app/api/v1/org/work-orders/[id]/work-parties/route';
import { GET as getOrganizationParties } from '@/app/api/v1/org/work-parties/route';
import { GET as getVolunteerParties } from '@/app/api/v1/work-parties/route';
import type { NewWorkPartyInput } from '@/lib/api/v1/types';

const order = {
  title: 'Clear the west trail', kind: 'repair', status: 'open',
  sites_pa: { namesite: 'Wagner Natural Area', organization_id: 3, is_active: true, archived_at: null },
};
const input: NewWorkPartyInput = {
  startsAtLocal: '2026-11-28T09:00',
  endsAtLocal: '2026-11-28T12:00',
  meetingPoint: 'West trailhead',
  hazardBriefing: 'Stay outside the marked cutting area.',
  roles: [
    { role: 'leader', spots: 1, certificateTypeIds: [] },
    { role: 'first_aider', spots: 1, certificateTypeIds: [10] },
    { role: 'chainsaw_operator', spots: 2, certificateTypeIds: [12] },
    { role: 'general_labourer', spots: 4, certificateTypeIds: [] },
  ],
};
const certificates = [{ id: 10, name: 'Standard First Aid' }, { id: 12, name: 'Chainsaw Level 3' }];
const party = {
  id: 23, work_order_id: 42, starts_at: '2026-11-28T15:00:00.000Z', ends_at: '2026-11-28T18:00:00.000Z',
  meeting_point: input.meetingPoint, hazard_briefing: input.hazardBriefing,
  work_party_roles: input.roles.map((role) => ({
    role: role.role, spots: role.spots,
    work_party_role_certificates: role.certificateTypeIds.map((id) => ({
      certification_types: certificates.find((certificate) => certificate.id === id),
    })),
  })),
};
const context = { params: Promise.resolve({ id: '42' }) };
const request = (path: string) => new Request(`http://localhost/api/v1/${path}`);
const post = (body: NewWorkPartyInput) => schedule(new Request(
  'http://localhost/api/v1/org/work-orders/42/work-parties', { method: 'POST', body: JSON.stringify(body) },
), context);
const read = (table: string, data: unknown) => reads.set(table, { data, error: null });
const caller = (role: string, approved: boolean) => mockUser.mockResolvedValue({
  data: { user: { id: 'caller', app_metadata: { role, authenticated: approved } } },
  error: null,
});
const expectFilter = (table: string, method: string, ...values: unknown[]) =>
  expect(queryCalls).toContainEqual({ table, method, values });

beforeEach(() => {
  jest.clearAllMocks();
  reads.clear();
  queryCalls.length = 0;
  caller('admin', true);
  mockRpc.mockReset().mockResolvedValue({ data: 23, error: null });
  read('work_orders', order);
  read('organization_admins', { organization_id: 3 });
});

it('(11.0.1 AT1, AT3) saves a later end, location and briefing in one call, and returns them on a new read', async () => {
  const saved = await post(input);
  expect(saved.status).toBe(200);
  expect(await saved.json()).toEqual({ id: 23 });
  expect(mockRpc).toHaveBeenCalledTimes(1);
  expect(mockRpc).toHaveBeenCalledWith('schedule_work_party', {
    party_order_id: 42, party_organization_id: 3, actor_id: 'caller',
    party_starts_at: party.starts_at, party_ends_at: party.ends_at,
    party_meeting_point: input.meetingPoint, party_hazard_briefing: input.hazardBriefing, party_roles: input.roles,
  });
  read('work_parties', [party]);
  caller('steward', true);
  const response = await getVolunteerParties(request('work-parties'), undefined);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([expect.objectContaining({
    id: 23, workOrderId: 42, startsAt: party.starts_at, endsAt: party.ends_at,
    meetingPoint: input.meetingPoint, hazardBriefing: input.hazardBriefing,
  })]);
  expectFilter('work_parties', 'eq', 'work_orders.status', 'open');
  expectFilter('work_parties', 'eq', 'work_orders.kind', 'repair');
  expectFilter('work_parties', 'is', 'work_orders.sites_pa.archived_at', null);
  expectFilter('work_parties', 'or', 'is_active.eq.true,is_active.is.null', { referencedTable: 'work_orders.sites_pa' });
  expectFilter('work_parties', 'gt', 'ends_at', expect.any(String));
});

it('(11.0.1 AT1) returns the schedule action and party history only for the admin organizations', async () => {
  read('work_orders', [{ id: 42 }]);
  read('organization_admins', [{ organization_id: 3 }]);
  read('work_parties', [party]);
  const response = await getOrganizationParties(request('org/work-parties'), undefined);
  expect(await response.json()).toMatchObject({ schedulableOrderIds: [42], parties: [{ id: 23 }] });
  expectFilter('organization_admins', 'eq', 'user_id', 'caller');
  expectFilter('work_orders', 'in', 'sites_pa.organization_id', [3]);
  expectFilter('work_parties', 'in', 'organization_id', [3]);
});

it('(11.0.1 AT1, AT2) hides the schedule action and returns no parties before the schema is installed', async () => {
  read('work_orders', [{ id: 42 }]);
  read('organization_admins', [{ organization_id: 3 }]);
  reads.set('work_parties', {
    data: null,
    error: { code: 'PGRST205', message: "Could not find the table 'public.work_parties' in the schema cache" },
  });
  const organization = await getOrganizationParties(request('org/work-parties'), undefined);
  expect(organization.status).toBe(200);
  expect(await organization.json()).toEqual({ schedulableOrderIds: [], parties: [] });
  caller('steward', true);
  const volunteer = await getVolunteerParties(request('work-parties'), undefined);
  expect(volunteer.status).toBe(200);
  expect(await volunteer.json()).toEqual([]);
});

it('(11.0.1 AT2) reports other read failures after the schema is installed', async () => {
  read('work_orders', [{ id: 42 }]);
  read('organization_admins', [{ organization_id: 3 }]);
  reads.set('work_parties', { data: null, error: { code: '42501', message: 'Permission denied' } });
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    expect((await getOrganizationParties(request('org/work-parties'), undefined)).status).toBe(500);
    caller('steward', true);
    expect((await getVolunteerParties(request('work-parties'), undefined)).status).toBe(500);
  } finally {
    log.mockRestore();
  }
});

it('(11.0.1 AT1) hides the schedule action before organization memberships are installed', async () => {
  reads.set('organization_admins', {
    data: null,
    error: { code: 'PGRST205', message: "Could not find the table 'public.organization_admins' in the schema cache" },
  });
  const response = await getOrganizationParties(request('org/work-parties'), undefined);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ schedulableOrderIds: [], parties: [] });
  expect(queryCalls.some((call) => call.table === 'work_parties')).toBe(false);
});

it('(11.0.1 AT1) refuses a volunteer, a user awaiting approval, and an admin outside the organization', async () => {
  caller('steward', true);
  expect((await post(input)).status).toBe(403);
  caller('admin', false);
  expect((await post(input)).status).toBe(403);
  expect((await getVolunteerParties(request('work-parties'), undefined)).status).toBe(403);
  expect(queryCalls).toEqual([]);
  caller('admin', true);
  read('organization_admins', null);
  expect((await post(input)).status).toBe(403);
  expect((await getOptions(request('org/work-orders/42/work-parties'), context)).status).toBe(403);
  expect(mockRpc).not.toHaveBeenCalled();
});

it.each([
  { ...order, kind: 'standing' },
  { ...order, kind: 'education' },
  { ...order, status: 'closed' },
  { ...order, sites_pa: { ...order.sites_pa, is_active: false } },
  { ...order, sites_pa: { ...order.sites_pa, archived_at: '2026-11-10' } },
])('(11.0.1 AT1) refuses an order or site that cannot be scheduled (%j)', async (unavailable) => {
  read('work_orders', unavailable);
  expect((await post(input)).status).toBe(409);
  expect(mockRpc).not.toHaveBeenCalled();
});

it('(11.0.1 AT1) refuses missing details and a second party on the same Edmonton date', async () => {
  expect((await post({ ...input, meetingPoint: '  ' })).status).toBe(400);
  expect((await post({ ...input, hazardBriefing: '' })).status).toBe(400);
  expect(mockRpc).not.toHaveBeenCalled();
  mockRpc.mockResolvedValue({ data: null, error: { code: '23505', message: 'duplicate key "work_parties_order_day_key"' } });
  const duplicate = await post(input);
  expect(duplicate.status).toBe(409);
  expect(await duplicate.json()).toEqual({ error: 'This work order already has a work party on that Edmonton date.' });
});

it('(11.0.1 AT2, 9.0.4 AT1) lists certificate choices for the order organization and all four roles for volunteers', async () => {
  read('certification_types', certificates);
  const options = await getOptions(request('org/work-orders/42/work-parties'), context);
  expect(await options.json()).toEqual({ title: order.title, siteName: order.sites_pa.namesite, certificates });
  expectFilter('certification_types', 'eq', 'organization_id', 3);
  caller('steward', true);
  read('work_parties', [party]);
  const response = await getVolunteerParties(request('work-parties'), undefined);
  const [saved] = await response.json();
  expect(saved.roles).toEqual([
    { role: 'leader', openSpots: 1, certificates: [] },
    { role: 'first_aider', openSpots: 1, certificates: [certificates[0]] },
    { role: 'chainsaw_operator', openSpots: 2, certificates: [certificates[1]] },
    { role: 'general_labourer', openSpots: 4, certificates: [] },
  ]);
});

it('(11.0.1 AT2) refuses zero spots, a missing First Aider, and a First Aider without a certificate', async () => {
  expect((await post({ ...input, roles: [{ ...input.roles[1], spots: 0 }] })).status).toBe(400);
  expect((await post({ ...input, roles: [input.roles[0]] })).status).toBe(400);
  expect((await post({ ...input, roles: [{ ...input.roles[1], certificateTypeIds: [] }] })).status).toBe(400);
  expect(mockRpc).not.toHaveBeenCalled();
});

it('(11.0.1 AT2) reports the database refusal for a certificate outside the organization', async () => {
  mockRpc.mockResolvedValue({ data: null, error: { code: 'PT400', message: 'Rejected' } });
  const response = await post({ ...input, roles: [{ ...input.roles[1], certificateTypeIds: [999] }] });
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: 'Choose certificate types from this organization.' });
});

it.each(['2026-11-28T08:00', input.startsAtLocal])('(11.0.1 AT3) refuses an earlier or equal end (%s)', async (end) => {
  const response = await post({ ...input, endsAtLocal: end });
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: 'The end time must be after the start time.' });
  expect(mockRpc).not.toHaveBeenCalled();
});

it('(11.0.1 AT3) refuses skipped and repeated Edmonton times and keeps both offsets across a clock change', async () => {
  expect((await post({ ...input, startsAtLocal: '2026-03-08T02:30' })).status).toBe(400);
  expect((await post({ ...input, startsAtLocal: '2025-11-02T01:30' })).status).toBe(400);
  expect(mockRpc).not.toHaveBeenCalled();
  expect((await post({ ...input, startsAtLocal: '2026-03-08T01:30', endsAtLocal: '2026-03-08T03:30' })).status).toBe(200);
  expect(mockRpc).toHaveBeenCalledWith('schedule_work_party', expect.objectContaining({
    party_starts_at: '2026-03-08T08:30:00.000Z', party_ends_at: '2026-03-08T09:30:00.000Z',
  }));
  expect((await post({ ...input, startsAtLocal: '2026-11-01T01:30', endsAtLocal: '2026-11-01T02:30' })).status).toBe(200);
  expect(mockRpc).toHaveBeenLastCalledWith('schedule_work_party', expect.objectContaining({
    party_starts_at: '2026-11-01T07:30:00.000Z', party_ends_at: '2026-11-01T08:30:00.000Z',
  }));
});
