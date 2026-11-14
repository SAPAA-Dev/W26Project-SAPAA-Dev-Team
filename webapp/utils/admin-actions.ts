'use server';

import { createServerSupabase } from './supabase/server';
import { fetchAll } from '@/lib/api/v1/server/db';
import { supabaseAdmin } from '../utils/supabase/admin';
import { requireApprovedAdmin } from './auth-checks';
import type { AdminUserAttributes, User as AuthUser } from '@supabase/supabase-js';

export interface User {
  id: string;
  email: string;
  role: string;
  authenticated: boolean;
  accessRejected?: boolean;
  /** F010 (#475): the person linked to this login, for the person profile route. */
  personId?: number;
  /** F010 (#475): the person link read failed, so the sheet cannot say if a link exists. */
  personLinkUnavailable?: boolean;
}

const NOT_ADMIN_ERROR = 'Only admins can manage user accounts.';
const USERS_PER_PAGE = 1000;

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export async function getAllUsers(): Promise<User[]> {
  try {
    await requireApprovedAdmin(NOT_ADMIN_ERROR);
  } catch (error) {
    if (error instanceof Error && error.message === NOT_ADMIN_ERROR) return [];
    throw error;
  }

  // listUsers returns one page, 50 users by default, so read every page.
  const users: AuthUser[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: USERS_PER_PAGE });

    if (error) {
      console.error('Failed to list users', error);
      return [];
    }

    users.push(...data.users);
    if (data.users.length < USERS_PER_PAGE) break;
  }

  const { links: personLinks, failed: personLinksFailed } = await readPersonLinks();
  return users.map((u) => {
    const personId = personLinks.get(u.id);
    return {
      id: u.id,
      email: u.email ?? '',
      role: u.app_metadata?.role ?? 'steward',
      authenticated: u.app_metadata?.authenticated ?? false,
      ...(u.app_metadata?.access_rejected === true && { accessRejected: true }),
      ...(personId !== undefined && { personId }),
      ...(personLinksFailed && { personLinkUnavailable: true }),
    };
  });
}

// F010 (#475): an account row opens the person profile of the login. A missing link is a clear
// result in the UI, never another person. Person tables from an older deployment give no links,
// so the account list still loads.
async function readPersonLinks(): Promise<{ links: Map<string, number>; failed: boolean }> {
  const links = new Map<string, number>();
  try {
    // The auth_user_id primary key gives a stable order for the pages.
    const rows = await fetchAll<{ auth_user_id: string | null; person_id: number | null }>((from, to) =>
      supabaseAdmin
        .from('person_logins')
        .select('auth_user_id, person_id')
        .order('auth_user_id')
        .range(from, to)
    );

    for (const row of rows) {
      if (typeof row.auth_user_id === 'string' && Number.isSafeInteger(row.person_id)) {
        links.set(row.auth_user_id, row.person_id as number);
      }
    }
  } catch (error) {
    console.error('Failed to read person links', error);
    return { links, failed: true };
  }
  return { links, failed: false };
}

export async function reassignReportOwner(responseId: number, userId: string): Promise<void> {
  await requireApprovedAdmin('Only admins can reassign reports.');
  if (!Number.isSafeInteger(responseId) || responseId <= 0) throw new Error('Invalid report.');
  if (typeof userId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    throw new Error('Select an approved account.');
  }

  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (error) throw new Error('The account could not be checked. Try again.');
  if (!data.user || data.user.app_metadata?.authenticated !== true ||
      !['admin', 'steward'].includes(data.user.app_metadata?.role)) {
    throw new Error('Select an approved account.');
  }

  const { error: updateError } = await createServerSupabase()
    .from('form_responses')
    .update({ user_id: userId })
    .eq('id', responseId)
    .is('archived_at', null)
    .select('id')
    .single();
  if (updateError) throw new Error('The report owner was not changed. Try again.');
}

export async function addUser(newUser: { email: string; password: string; role?: string; authenticated?:boolean}) {
  try {
    try {
      await requireApprovedAdmin(NOT_ADMIN_ERROR);
    } catch (error) {
      if (error instanceof Error && error.message === NOT_ADMIN_ERROR) {
        return { success: false, error: NOT_ADMIN_ERROR };
      }
      throw error;
    }

    const { email, password, role = 'steward', authenticated = false } = newUser;

    const { error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      app_metadata: { role, authenticated }
    });

    if (error) return { success: false, error: error.message };

    return { success: true };
  } catch (e) {
    console.error('Add user failed', e);
    return { success: false, error: errorMessage(e) };
  }
}

export async function deleteUser(userId: string) {
  try {
    try {
      await requireApprovedAdmin(NOT_ADMIN_ERROR);
    } catch (error) {
      if (error instanceof Error && error.message === NOT_ADMIN_ERROR) {
        return { success: false, error: NOT_ADMIN_ERROR };
      }
      throw error;
    }

    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (e) {
    console.error('Delete user failed', e);
    return { success: false, error: errorMessage(e) };
  }
}


export async function updateUser(data: {
  id: string;
  email: string;
  password?: string;
  role: string;
  authenticated: boolean;
  accessRejected?: boolean;
}) {
  try {
    const caller = await requireApprovedAdmin(NOT_ADMIN_ERROR);
    const { id, email, password, role, authenticated, accessRejected } = data;
    if (accessRejected !== undefined && typeof accessRejected !== 'boolean') {
      return { success: false, error: 'Invalid account rejection value.' };
    }
    if (accessRejected && authenticated !== false) {
      return { success: false, error: 'An account cannot be approved and rejected at the same time.' };
    }
    if (accessRejected && caller.userId === id) {
      return { success: false, error: 'You cannot reject your own account.' };
    }

    const { data: existing, error: lookupError } = await supabaseAdmin.auth.admin.getUserById(id);
    if (lookupError || !existing?.user) {
      return { success: false, error: lookupError?.message ?? 'User not found.' };
    }

    // Preserve provider metadata. Approval clears any earlier account rejection.
    const rejection = authenticated ? false : accessRejected;
    const updateRejection = rejection === true ||
      (rejection === false && existing.user.app_metadata?.access_rejected === true);
    const attrs: AdminUserAttributes = {
      email,
      app_metadata: {
        ...existing.user.app_metadata,
        role,
        authenticated,
        ...(updateRejection && { access_rejected: rejection }),
      }
    };
    if (password) attrs.password = password;

    const { data: updatedUser, error } =
      await supabaseAdmin.auth.admin.updateUserById(id, attrs);

    if (error) return { success: false, error: error.message };

    return { success: true, data: updatedUser };
  } catch (e) {
    if (e instanceof Error && e.message === NOT_ADMIN_ERROR) {
      return { success: false, error: NOT_ADMIN_ERROR };
    }
    console.error('Update user failed', e);
    return { success: false, error: errorMessage(e) };
  }
}
