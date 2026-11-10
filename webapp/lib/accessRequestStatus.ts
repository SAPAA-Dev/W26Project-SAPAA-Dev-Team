import type { User } from '@supabase/supabase-js';
import type { createClient } from '@/utils/supabase/server';

export type AccessRequestStatus = {
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string | null;
};

export async function readAccessRequestStatus(
  supabase: Awaited<ReturnType<typeof createClient>>,
  user: Pick<User, 'id' | 'app_metadata'>,
) {
  // Account review can reject a login that has no formal request or terms record.
  if (user.app_metadata?.access_rejected === true) {
    const request: AccessRequestStatus = { status: 'rejected', createdAt: null };
    return { request, error: null, tableMissing: false };
  }

  const { data, error } = await supabase
    .from('access_requests')
    .select('status, created_at')
    .eq('user_id', user.id)
    .maybeSingle();

  const request: AccessRequestStatus | null = data
    ? { status: data.status, createdAt: data.created_at }
    : null;
  const tableMissing = error?.code === '42P01' || error?.code === 'PGRST205';
  return { request, error, tableMissing };
}
