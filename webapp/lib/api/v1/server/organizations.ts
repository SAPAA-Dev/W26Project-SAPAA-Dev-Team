import type { Organization, OrganizationDetail } from '../types';
import { HttpError, requireAdmin, type Caller } from './auth';
import { db, fetchAll } from './db';

const MAX_NAME_LENGTH = 200;
const SUPER_USER_ONLY = 'Only a Super-User can change an organization.';
const ORGANIZATION_NOT_FOUND = 'Organization not found.';

function organizationId(rawId: string): number {
  const id = Number(rawId);
  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(id) || id < 1) {
    throw new HttpError(400, 'Enter a valid organization ID.');
  }
  return id;
}

function isMissingFunction(code: string | undefined): boolean {
  return code === 'PGRST202' || code === '42883';
}

async function isSuperUser(caller: Caller): Promise<boolean> {
  const { data, error } = await db().rpc('actor_is_super_user', { p_actor: caller.userId });
  // Approved admins can still view details while Super-User permissions are unavailable.
  if (isMissingFunction(error?.code)) return false;
  if (error) throw new Error(error.message);
  return data === true;
}

async function requireSuperUser(caller: Caller): Promise<void> {
  if (!caller.isAdmin || caller.token || !(await isSuperUser(caller))) {
    throw new HttpError(403, SUPER_USER_ONLY);
  }
}

export async function getOrganization(caller: Caller, rawId: string): Promise<OrganizationDetail> {
  requireAdmin(caller);
  const id = organizationId(rawId);

  const { data, error } = await db().from('organizations')
    .select('id, name, created_at')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new HttpError(404, ORGANIZATION_NOT_FOUND);

  const [sites, canManage] = await Promise.all([
    fetchAll<{ id: number; namesite: string; archived_at: string | null }>((from, to) =>
      db().from('sites_pa')
        .select('id, namesite, archived_at')
        .eq('organization_id', id)
        .order('namesite')
        .order('id')
        .range(from, to),
    ),
    isSuperUser(caller),
  ]);

  return {
    id: data.id,
    name: data.name,
    createdAt: data.created_at,
    sites: sites.map((site) => ({
      id: site.id,
      name: site.namesite,
      archived: site.archived_at !== null,
    })),
    canManage,
  };
}

export async function renameOrganization(caller: Caller, rawId: string, body: unknown): Promise<Organization> {
  await requireSuperUser(caller);
  const id = organizationId(rawId);
  const name = body && typeof body === 'object' && 'name' in body && typeof body.name === 'string'
    ? body.name.trim()
    : '';
  if (!name) throw new HttpError(400, 'Enter an organization name.');
  // The database counts characters (char_length), not UTF-16 units.
  if (Array.from(name).length > MAX_NAME_LENGTH) {
    throw new HttpError(400, 'Use 200 characters or fewer for the organization name.');
  }

  const { error } = await db().rpc('rename_organization', { p_id: id, p_name: name, p_actor: caller.userId });
  if (error?.code === 'PT403') throw new HttpError(403, SUPER_USER_ONLY);
  if (error?.code === 'PT400') throw new HttpError(400, error.message);
  if (error?.code === 'PT404') throw new HttpError(404, ORGANIZATION_NOT_FOUND);
  if (error?.code === 'PT409' || error?.code === '23505') {
    throw new HttpError(409, 'An organization with that name already exists.');
  }
  if (isMissingFunction(error?.code)) throw new HttpError(503, 'Organization renaming is unavailable on this server.');
  if (error) throw new Error(error.message);
  return { id, name };
}

export async function removeOrganization(caller: Caller, rawId: string): Promise<{ id: number }> {
  await requireSuperUser(caller);
  const id = organizationId(rawId);
  const { error } = await db().rpc('remove_unlinked_organization', { p_id: id, p_actor: caller.userId });
  if (error?.code === 'PT403') throw new HttpError(403, SUPER_USER_ONLY);
  if (error?.code === 'PT404') throw new HttpError(404, ORGANIZATION_NOT_FOUND);
  if (error?.code === 'PT409') throw new HttpError(409, error.message);
  if (isMissingFunction(error?.code)) throw new HttpError(503, 'Organization removal is unavailable on this server.');
  if (error) throw new Error(error.message);
  return { id };
}
