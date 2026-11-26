'use server';

import { createServerSupabase } from './supabase/server';
import { fetchAll } from '@/lib/api/v1/server/db';
import { supabaseAdmin } from '../utils/supabase/admin';
import { requireApprovedAdmin } from './auth-checks';
import type { AdminUserAttributes, User as AuthUser } from '@supabase/supabase-js';

export interface AccessRequestDetails {
  fullName: string;
  email: string;
  phone: string | null;
  reason: string;
  otherDetails: string | null;
  status: 'pending' | 'approved' | 'rejected';
  termsVersion: number;
  terms: [string, string] | null;
  acceptedAt: string;
  createdAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
}

export interface User {
  id: string;
  email: string;
  role: string;
  authenticated: boolean;
  accessRejected?: boolean;
  request?: AccessRequestDetails;
  /** F010 (#475): the person linked to this login, for the person profile route. */
  personId?: number;
  /** F010 (#475): the person link read failed, so the sheet cannot say if a link exists. */
  personLinkUnavailable?: boolean;
  /** F014a (#530): the display name of the linked person, when the login has one. */
  displayName?: string;
  /** F014a (#530): the permanent member number of the linked person, when the login has one. */
  memberNo?: string;
}

type AccessRequestRow = {
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  reason: string;
  other_details: string | null;
  status: AccessRequestDetails['status'];
  terms_version: number;
  accepted_at: string;
  created_at: string;
  decided_by: string | null;
  decided_at: string | null;
  access_terms: { term_one: string; term_two: string } | null;
};

const NOT_ADMIN_ERROR = 'Only admins can manage user accounts.';
const USERS_PER_PAGE = 1000;
const REQUESTS_PER_PAGE = 1000;
const REQUESTS_NOT_LOADED = 'Access requests could not load. Try again.';

async function readAccessRequests(): Promise<AccessRequestRow[]> {
  const rows: AccessRequestRow[] = [];
  for (let from = 0; ; from += REQUESTS_PER_PAGE) {
    const { data, error } = await supabaseAdmin
      .from('access_requests')
      .select('user_id, full_name, email, phone, reason, other_details, status, terms_version, accepted_at, created_at, decided_by, decided_at, access_terms(term_one, term_two)')
      .order('created_at', { ascending: true })
      .range(from, from + REQUESTS_PER_PAGE - 1);
    if (error) {
      console.error('Failed to read access requests', error);
      throw new Error(REQUESTS_NOT_LOADED);
    }
    rows.push(...(data as unknown as AccessRequestRow[]));
    if (data.length < REQUESTS_PER_PAGE) return rows;
  }
}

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

  const requests = new Map((await readAccessRequests()).map((row) => [row.user_id, row]));
  const emails = new Map(users.map((u) => [u.id, u.email ?? '']));
  const { links: personLinks, failed: personLinksFailed } = await readPersonLinks();

  return users.map((u) => {
    const row = requests.get(u.id);
    const person = personLinks.get(u.id);
    return {
      id: u.id,
      email: u.email ?? '',
      role: u.app_metadata?.role ?? 'steward',
      authenticated: u.app_metadata?.authenticated ?? false,
      ...(u.app_metadata?.access_rejected === true && { accessRejected: true }),
      ...(row && {
        request: {
          fullName: row.full_name,
          email: row.email,
          phone: row.phone,
          reason: row.reason,
          otherDetails: row.other_details,
          status: row.status,
          termsVersion: row.terms_version,
          terms: row.access_terms ? [row.access_terms.term_one, row.access_terms.term_two] : null,
          acceptedAt: row.accepted_at,
          createdAt: row.created_at,
          decidedBy: row.decided_by ? emails.get(row.decided_by) || 'A removed admin' : null,
          decidedAt: row.decided_at,
        },
      }),
      ...(person && {
        personId: person.id,
        ...(person.displayName ? { displayName: person.displayName } : {}),
        ...(person.memberNo ? { memberNo: person.memberNo } : {}),
      }),
      ...(personLinksFailed && { personLinkUnavailable: true }),
    };
  });
}

const DECISION_FAILED = 'The decision was not saved. Reload and try again.';

async function saveDecision(userId: string, decision: 'approved' | 'rejected' | 'pending', adminId: string) {
  const { data, error } = await supabaseAdmin.rpc('decide_access_request', {
    target_user_id: userId,
    decision,
    admin_user_id: adminId,
  });
  const row = Array.isArray(data) && data.length === 1 ? data[0] : null;
  if (error || !row) {
    console.error('Failed to save the access decision', error);
    return { success: false as const, error: error?.code === 'P0002' ? 'User not found.' : DECISION_FAILED };
  }
  return { success: true as const, alreadyDecided: row.already_decided === true };
}

export async function decideAccessRequest(userId: string, decision: 'approved' | 'rejected') {
  try {
    const caller = await requireApprovedAdmin(NOT_ADMIN_ERROR);
    if (
      typeof userId !== 'string' ||
      userId.length !== 36 ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)
    ) {
      return { success: false, error: 'User not found.' };
    }
    if (decision !== 'approved' && decision !== 'rejected') {
      return { success: false, error: 'Choose approve or reject.' };
    }
    if (decision === 'rejected' && caller.userId === userId) {
      return { success: false, error: 'You cannot reject your own account.' };
    }
    return await saveDecision(userId, decision, caller.userId);
  } catch (e) {
    if (e instanceof Error && e.message === NOT_ADMIN_ERROR) return { success: false, error: NOT_ADMIN_ERROR };
    console.error('Access decision failed', e);
    return { success: false, error: DECISION_FAILED };
  }
}

// F010 (#475): an account row opens the person profile of the login. A missing link is a clear
// result in the UI, never another person. Person tables from an older deployment give no links,
// so the account list still loads.
// F014a (#530): the same read also gives the display name and member number that the report owner
// picker shows. They are optional, because a login can have no linked person.
interface PersonLink {
  id: number;
  displayName: string | null;
  memberNo: string | null;
}

async function readPersonLinks(): Promise<{ links: Map<string, PersonLink>; failed: boolean }> {
  const links = new Map<string, PersonLink>();
  try {
    // The auth_user_id primary key gives a stable order for the pages.
    const rows = await fetchAll<{
      auth_user_id: string | null;
      person_id: number | null;
      people: { display_name: string | null; member_no: string | null } | null;
    }>((from, to) =>
      supabaseAdmin
        .from('person_logins')
        .select('auth_user_id, person_id, people(display_name, member_no)')
        .order('auth_user_id')
        .range(from, to)
    );

    for (const row of rows) {
      if (typeof row.auth_user_id === 'string' && Number.isSafeInteger(row.person_id)) {
        links.set(row.auth_user_id, {
          id: row.person_id as number,
          displayName: row.people?.display_name ?? null,
          memberNo: row.people?.member_no ?? null,
        });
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

    // F010c (#502): createUser sends no email, so the new account stayed unverified. Ask Auth to
    // send the sign-up verification email, and report a refused dispatch apart from the account.
    const { error: emailError } = await supabaseAdmin.auth.resend({ type: 'signup', email });
    if (emailError) {
      console.error('Verification email not sent', emailError);
      return { success: true, emailError: emailError.message || 'The email service refused the request.' };
    }

    return { success: true };
  } catch (e) {
    console.error('Add user failed', e);
    return { success: false, error: errorMessage(e) };
  }
}

export async function deleteUser(userId: string) {
  try {
    let caller: { userId: string };
    try {
      caller = await requireApprovedAdmin(NOT_ADMIN_ERROR);
    } catch (error) {
      if (error instanceof Error && error.message === NOT_ADMIN_ERROR) {
        return { success: false, error: NOT_ADMIN_ERROR };
      }
      throw error;
    }

    if (typeof userId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      return { success: false, error: 'Invalid account ID.' };
    }
    const accountId = userId.toLowerCase();

    // The Accounts page disables the control for the signed-in admin. The server repeats the
    // rule so a direct call cannot delete the caller's own account.
    if (caller.userId.toLowerCase() === accountId) {
      return { success: false, error: 'You cannot delete your own account.' };
    }

    const { error } = await supabaseAdmin.auth.admin.deleteUser(accountId);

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

    // Pending also goes through the database function, so the request and the account flags stay in step.
    const decision = authenticated ? 'approved' : accessRejected ? 'rejected' : 'pending';
    const saved = await saveDecision(id, decision, caller.userId);
    if (!saved.success) return saved;

    // Preserve provider metadata. The flags repeat what the database function just saved.
    const rejection = decision === 'rejected';
    const updateRejection = rejection || existing.user.app_metadata?.access_rejected === true;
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

    if (error) {
      return {
        success: false,
        error: saved.alreadyDecided
          ? error.message
          : `The access decision was saved, but the other changes were not: ${error.message}`,
      };
    }

    return { success: true, data: updatedUser };
  } catch (e) {
    if (e instanceof Error && e.message === NOT_ADMIN_ERROR) {
      return { success: false, error: NOT_ADMIN_ERROR };
    }
    console.error('Update user failed', e);
    return { success: false, error: errorMessage(e) };
  }
}
