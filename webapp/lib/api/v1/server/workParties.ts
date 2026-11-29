import 'server-only';

import type {
  OrganizationWorkParties, WorkParty, WorkPartyCertificate, WorkPartyRoleKey, WorkPartyScheduleOptions, WorkPartySignUp,
} from '../types';
import { HttpError, type Caller } from './auth';
import { requireOrganizationAdmin } from './certificationTypes';
import { db, fetchAll } from './db';
import { requireAdmin } from './orgConditions';
import { parseWorkPartyInput, WorkPartyInputError, workPartyRoles } from '@/lib/poc/workParties';

// The embedded sign-up list stops at the PostgREST row limit, so read a count instead. The
// caller's own rows come from readSignedUpRoleIds, which does not truncate.
const partyFields = `
  id, work_order_id, starts_at, ends_at, meeting_point, hazard_briefing,
  work_party_roles(
    id, role, spots, work_party_role_certificates(certification_types(id, name)), work_party_role_signups(count)
  )
`;
const openRepairMessage = 'Only open repair orders at active sites can have a work party.';

interface PartyRow {
  id: number;
  work_order_id: number;
  starts_at: string;
  ends_at: string;
  meeting_point: string;
  hazard_briefing: string;
  work_party_roles: {
    id: number;
    role: WorkPartyRoleKey;
    spots: number;
    work_party_role_certificates: { certification_types: WorkPartyCertificate }[];
    work_party_role_signups: { count: number }[];
  }[];
}

interface ScheduleOrder {
  title: string;
  kind: string;
  status: string;
  sites_pa: { namesite: string; organization_id: number | null; is_active: boolean | null; archived_at: string | null };
}

type PostgrestPage = (from: number, to: number) => PromiseLike<{
  data: unknown;
  error: { code: string; message: string } | null;
}>;

async function readOptionalRows<Row>(page: PostgrestPage): Promise<Row[] | null> {
  let tableMissing = false;
  const rows = await fetchAll<Row>(async (from, to) => {
    const result = await page(from, to);
    // PGRST205 means the table in the request path is absent from the schema cache.
    if (from === 0 && result.error?.code === 'PGRST205') {
      tableMissing = true;
      return { data: [], error: null };
    }
    return result;
  });
  return tableMissing ? null : rows;
}

function toParty(row: PartyRow, signedUpRoleIds: Set<number>): WorkParty {
  return {
    id: row.id,
    workOrderId: row.work_order_id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    meetingPoint: row.meeting_point,
    hazardBriefing: row.hazard_briefing,
    roles: row.work_party_roles.map((role) => ({
      role: role.role,
      // The user ids stay on the server. The client gets only the count and its own sign-up.
      openSpots: Math.max(0, role.spots - (role.work_party_role_signups[0]?.count ?? 0)),
      signedUp: signedUpRoleIds.has(role.id),
      certificates: role.work_party_role_certificates.map((link) => link.certification_types)
        .sort((first, second) => first.name.localeCompare(second.name)),
    })).sort((first, second) => workPartyRoles.indexOf(first.role) - workPartyRoles.indexOf(second.role)),
  };
}

async function readSignedUpRoleIds(userId: string): Promise<Set<number>> {
  const rows = await fetchAll<{ work_party_role_id: number }>((from, to) =>
    db().from('work_party_role_signups').select('work_party_role_id').eq('user_id', userId)
      .order('work_party_role_id').range(from, to),
  );
  return new Set(rows.map((row) => row.work_party_role_id));
}

export async function listOrganizationWorkParties(caller: Caller): Promise<OrganizationWorkParties> {
  requireAdmin(caller);
  const memberships = await readOptionalRows<{ organization_id: number }>((from, to) =>
    db().from('organization_admins').select('organization_id').eq('user_id', caller.userId)
      .order('organization_id').range(from, to),
  );
  const emptyResult = { schedulableOrderIds: [], parties: [] };
  if (memberships === null) return emptyResult;
  if (memberships.length === 0) {
    // A zero-row GET keeps the missing-table error body without reading any party data.
    const { error } = await db().from('work_parties').select('id').limit(0);
    return error ? emptyResult : { ...emptyResult, hasOrganizationAdminAccess: false };
  }
  const organizationIds = memberships.map((membership) => membership.organization_id);

  const [orders, parties] = await Promise.all([
    fetchAll<{ id: number }>((from, to) =>
      db().from('work_orders').select('id, sites_pa!inner(organization_id)')
        .in('sites_pa.organization_id', organizationIds).is('sites_pa.archived_at', null)
        .or('is_active.eq.true,is_active.is.null', { referencedTable: 'sites_pa' })
        .eq('kind', 'repair').eq('status', 'open').order('id').range(from, to),
    ),
    readOptionalRows<PartyRow>((from, to) =>
      db().from('work_parties').select(partyFields).in('organization_id', organizationIds)
        .order('starts_at').order('id').range(from, to),
    ),
  ]);
  if (parties === null) return emptyResult;
  const signedUpRoleIds = await readSignedUpRoleIds(caller.userId);
  return {
    schedulableOrderIds: orders.map((order) => order.id),
    parties: parties.map((party) => toParty(party, signedUpRoleIds)),
    hasOrganizationAdminAccess: true,
  };
}

export async function listVolunteerWorkParties(caller: Caller, now = new Date()): Promise<WorkParty[]> {
  const parties = await readOptionalRows<PartyRow>((from, to) =>
    db().from('work_parties').select(`${partyFields}, work_orders!inner(sites_pa!inner(id))`)
      .eq('work_orders.status', 'open').eq('work_orders.kind', 'repair').is('work_orders.sites_pa.archived_at', null)
      .or('is_active.eq.true,is_active.is.null', { referencedTable: 'work_orders.sites_pa' })
      .gt('ends_at', now.toISOString()).order('starts_at').order('id').range(from, to),
  );
  if (!parties) return [];
  const signedUpRoleIds = await readSignedUpRoleIds(caller.userId);
  return parties.map((party) => toParty(party, signedUpRoleIds));
}

async function requireSchedulableOrder(caller: Caller, rawId: string) {
  requireAdmin(caller);
  const id = /^\d+$/.test(rawId) ? Number(rawId) : NaN;
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'The work order id is not valid.');
  const { data, error } = await db().from('work_orders')
    .select('title, kind, status, sites_pa!inner(namesite, organization_id, is_active, archived_at)')
    .eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  const order = data as unknown as ScheduleOrder | null;
  if (!order) throw new HttpError(404, 'Work order not found.');
  const site = order.sites_pa;
  const organizationId = site.organization_id;
  if (organizationId === null) throw new HttpError(403, 'This work order has no organization.');
  await requireOrganizationAdmin(caller, organizationId);
  if (order.kind !== 'repair' || order.status !== 'open' || site.is_active === false || site.archived_at !== null) {
    throw new HttpError(409, openRepairMessage);
  }
  return { id, organizationId, title: order.title, siteName: site.namesite };
}

export async function getWorkPartyScheduleOptions(caller: Caller, rawId: string): Promise<WorkPartyScheduleOptions> {
  const { organizationId, title, siteName } = await requireSchedulableOrder(caller, rawId);
  const certificates = await fetchAll<WorkPartyCertificate>((from, to) =>
    db().from('certification_types').select('id, name').eq('organization_id', organizationId)
      .order('name').order('id').range(from, to),
  );
  return { title, siteName, certificates };
}

export async function scheduleWorkParty(caller: Caller, rawId: string, value: unknown): Promise<{ id: number }> {
  const { id, organizationId } = await requireSchedulableOrder(caller, rawId);
  let input: ReturnType<typeof parseWorkPartyInput>;
  try {
    input = parseWorkPartyInput(value);
  } catch (error) {
    if (error instanceof WorkPartyInputError) throw new HttpError(400, error.message);
    throw error;
  }

  const { data, error } = await db().rpc('schedule_work_party', {
    party_order_id: id,
    party_organization_id: organizationId,
    actor_id: caller.userId,
    party_starts_at: input.startsAt,
    party_ends_at: input.endsAt,
    party_meeting_point: input.meetingPoint,
    party_hazard_briefing: input.hazardBriefing,
    party_roles: input.roles,
  });
  if (error?.code === 'PT400') throw new HttpError(400, 'Choose certificate types from this organization.');
  if (error?.code === 'PT403') throw new HttpError(403, 'You do not manage this organization.');
  if (error?.code === 'PT409') throw new HttpError(409, openRepairMessage);
  if (error?.code === '23505' && error.message.includes('work_parties_order_day_key')) {
    throw new HttpError(409, 'This work order already has a work party on that Edmonton date.');
  }
  if (error || !Number.isSafeInteger(data)) throw new Error(error?.message ?? 'The work party was not saved.');
  return { id: data as number };
}

export async function signUpForWorkPartyRole(caller: Caller, rawId: string, value: unknown): Promise<WorkPartySignUp> {
  const partyId = /^\d+$/.test(rawId) ? Number(rawId) : NaN;
  if (!Number.isSafeInteger(partyId) || partyId < 1) throw new HttpError(400, 'The work party id is not valid.');
  const role = (value as { role?: unknown } | null)?.role;
  if (typeof role !== 'string' || !workPartyRoles.includes(role as WorkPartyRoleKey)) {
    throw new HttpError(400, 'Choose a work party role.');
  }

  const { data, error } = await db().rpc('sign_up_for_work_party_role', {
    p_party: partyId, p_role: role, p_actor: caller.userId,
  });
  if (error?.code === 'P0002') throw new HttpError(404, 'Work party role not found.');
  if (error?.code === 'PT409') throw new HttpError(409, error.message);
  if (error?.code === '42501') throw new HttpError(403, error.message);
  if (error) throw new Error(error.message);
  const result = data as { signed_up: boolean; missing_certifications: string[] } | null;
  if (result?.signed_up === true) return { partyId, role: role as WorkPartyRoleKey, signedUp: true };
  if (!result?.missing_certifications?.length) throw new Error('The sign-up was not saved.');
  throw new HttpError(403, `You need an approved certificate that is valid on the work party date: ${
    result.missing_certifications.join(', ')}.`);
}
