'use server';

import type { AccessTerms, AccessTermsVersion, SaveAccessTermsResult } from '@/lib/accessTerms';
import { ACCESS_TERM_MAX_LENGTH } from '@/lib/accessTerms';
import { revalidatePath } from 'next/cache';
import { requireApprovedAdmin } from '@/utils/auth-checks';
import { createServerSupabase } from '@/utils/supabase/server';

const ADMIN_MESSAGE = 'Only approved admins can manage access terms.';

interface VersionRow {
  version: number;
  term_one: string;
  term_two: string;
  updated_by: string | null;
  created_at: string;
}

const LENGTH_MESSAGE = `Each access term must be ${ACCESS_TERM_MAX_LENGTH} characters or fewer.`;

// The admin page shows a name or email, not the raw user ID of the editor (AT6).
async function editorLabel(service: ReturnType<typeof createServerSupabase>, userId: string | null) {
  if (!userId) return null;
  try {
    const { data, error } = await service.auth.admin.getUserById(userId);
    const metadata = (data?.user?.user_metadata ?? {}) as Record<string, unknown>;
    const name = [metadata.full_name, metadata.name].find((value) => typeof value === 'string' && value.trim());
    if (!error && typeof name === 'string') return name.trim();
    if (!error && data?.user?.email) return data.user.email;
  } catch {
    // The terms still load when the account lookup fails.
  }
  return 'Unknown administrator';
}

export async function getAdminAccessTerms(): Promise<AccessTermsVersion> {
  await requireApprovedAdmin(ADMIN_MESSAGE);
  const service = createServerSupabase();
  const { data, error } = await service
    .from('access_terms')
    .select('version, term_one, term_two, updated_by, created_at')
    .eq('is_active', true)
    .maybeSingle();
  if (error) throw new Error('The access terms did not load.');
  const version = data as VersionRow | null;
  if (!version || !Number.isSafeInteger(version.version) || version.version < 1
    || !version.term_one?.trim() || !version.term_two?.trim()) {
    throw new Error('The active access terms are not available.');
  }
  return {
    version: version.version,
    terms: [version.term_one, version.term_two],
    updatedBy: await editorLabel(service, version.updated_by),
    updatedAt: version.created_at,
  };
}

export async function saveAccessTerms(expectedVersion: number, terms: AccessTerms): Promise<SaveAccessTermsResult> {
  const { userId } = await requireApprovedAdmin(ADMIN_MESSAGE);
  if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1) {
    return { success: false, error: 'Reload this page before saving.', reloadRequired: true };
  }
  if (!Array.isArray(terms) || terms.length !== 2
    || terms.some((term) => typeof term !== 'string' || !term.trim())) {
    return { success: false, error: 'Both access terms are required.' };
  }
  const normalizedTerms = terms.map((term) => term.trim());
  if (normalizedTerms.some((term) => term.length > ACCESS_TERM_MAX_LENGTH)) {
    return { success: false, error: LENGTH_MESSAGE };
  }

  const { data, error } = await createServerSupabase().rpc('publish_access_terms', {
    expected_version: expectedVersion,
    new_term_one: normalizedTerms[0],
    new_term_two: normalizedTerms[1],
    editor_user_id: userId,
  });
  if (error?.code === '40001') {
    return { success: false, error: 'The terms changed. Reload this page before saving.', reloadRequired: true };
  }
  if (error?.code === '22001') return { success: false, error: LENGTH_MESSAGE };
  if (error) return { success: false, error: 'The save could not be confirmed. Reload this page.', reloadRequired: true };
  if (typeof data !== 'number' || !Number.isSafeInteger(data) || data < 1) {
    return { success: false, error: 'The save could not be confirmed. Reload this page.', reloadRequired: true };
  }
  const version = data;
  revalidatePath('/admin/access-terms');
  return { success: true, version };
}
