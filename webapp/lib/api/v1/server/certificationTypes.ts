import 'server-only';

import type { CertificationType, OrganizationCertificationTypes } from '../types';
import { HttpError, type Caller } from './auth';
import { db, fetchAll } from './db';
import { requireAdmin } from './orgConditions';

interface CertificationTypeRow {
  id: number;
  organization_id: number;
  name: string;
  description: string;
  issuer: string;
  expiry_required: boolean;
}

interface MembershipRow {
  organization_id: number;
  organizations: { id: number; name: string } | null;
}

const fields = 'id, organization_id, name, description, issuer, expiry_required';
const duplicateMessage = 'This organization already has a certification type with that name.';

function positiveId(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new HttpError(400, `${field} must be a valid id.`);
  }
  return value;
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'Invalid certification type.');
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, field: string, limit: number, required = false): string {
  if (typeof value !== 'string') throw new HttpError(400, `${field} must be text.`);
  const result = value.trim();
  if (required && !result) throw new HttpError(400, `${field} is required.`);
  if (result.length > limit) throw new HttpError(400, `${field} must be at most ${limit} characters.`);
  return result;
}

function optionalBoolean(value: unknown, field: string): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'boolean') throw new HttpError(400, `${field} must be true or false.`);
  return value;
}

/** AT3 also holds where the unique index on lower(name) is missing; the index still catches a race. */
async function requireNewName(organizationId: number, name: string): Promise<void> {
  const { data, error } = await db()
    .from('certification_types')
    .select('name')
    .eq('organization_id', organizationId)
    .ilike('name', name.replace(/[\\%_]/g, '\\$&'));
  if (error) throw new Error(error.message);
  // PostgREST reads * in a pattern as %, so compare exactly to drop any wider match.
  const lowerName = name.toLowerCase();
  if ((data as { name: string }[] | null)?.some((row) => row.name.toLowerCase() === lowerName)) {
    throw new HttpError(409, duplicateMessage);
  }
}

export async function requireOrganizationAdmin(caller: Caller, organizationId: number): Promise<void> {
  requireAdmin(caller);
  const { data, error } = await db()
    .from('organization_admins')
    .select('organization_id')
    .eq('organization_id', organizationId)
    .eq('user_id', caller.userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new HttpError(403, 'You do not manage this organization.');
}

function toType(row: CertificationTypeRow): CertificationType {
  return {
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    description: row.description,
    issuer: row.issuer,
    expiryRequired: row.expiry_required,
  };
}

export async function listCertificationTypes(caller: Caller): Promise<OrganizationCertificationTypes[]> {
  requireAdmin(caller);
  const memberships = await fetchAll<MembershipRow>((from, to) =>
    db().from('organization_admins')
      .select('organization_id, organizations(id, name)')
      .eq('user_id', caller.userId)
      .order('organization_id')
      .range(from, to),
  );
  const organizations = memberships.map((membership) => membership.organizations).filter((organization) => organization !== null);
  if (!organizations.length) return [];

  const rows = await fetchAll<CertificationTypeRow>((from, to) =>
    db().from('certification_types')
      .select(fields)
      .in('organization_id', organizations.map((organization) => organization.id))
      .order('name')
      .order('id')
      .range(from, to),
  );
  return organizations
    .map((organization) => ({
      ...organization,
      types: rows.filter((row) => row.organization_id === organization.id).map(toType),
    }))
    .sort((first, second) => first.name.localeCompare(second.name));
}

export async function createCertificationType(caller: Caller, value: unknown): Promise<CertificationType> {
  requireAdmin(caller);
  const input = object(value);
  const organizationId = positiveId(input.organizationId, 'Organization');
  const name = text(input.name, 'Name', 200, true);
  const description = text(input.description, 'Description', 4000);
  const issuer = text(input.issuer, 'Issuer', 200);
  const expiryRequired = optionalBoolean(input.expiryRequired, 'Expiry required');
  await requireOrganizationAdmin(caller, organizationId);
  await requireNewName(organizationId, name);

  const { data, error } = await db()
    .from('certification_types')
    .insert({ organization_id: organizationId, name, description, issuer, ...(expiryRequired === undefined ? {} : { expiry_required: expiryRequired }) })
    .select(fields)
    .single();
  if (error?.code === '23505') throw new HttpError(409, duplicateMessage);
  if (error || !data) throw new Error(error?.message ?? 'The certification type was not saved.');
  return toType(data as CertificationTypeRow);
}

export async function editCertificationType(caller: Caller, rawId: string, value: unknown): Promise<CertificationType> {
  requireAdmin(caller);
  if (!/^\d+$/.test(rawId)) throw new HttpError(400, 'Certification type must be a valid id.');
  const id = positiveId(Number(rawId), 'Certification type');
  const input = object(value);
  const organizationId = positiveId(input.organizationId, 'Organization');
  const description = text(input.description, 'Description', 4000);
  const issuer = text(input.issuer, 'Issuer', 200);
  const expiryRequired = optionalBoolean(input.expiryRequired, 'Expiry required');
  await requireOrganizationAdmin(caller, organizationId);

  const { data, error } = await db()
    .from('certification_types')
    .update({ description, issuer, ...(expiryRequired === undefined ? {} : { expiry_required: expiryRequired }) })
    .eq('id', id)
    .eq('organization_id', organizationId)
    .select(fields)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new HttpError(404, 'Certification type not found.');
  return toType(data as CertificationTypeRow);
}
