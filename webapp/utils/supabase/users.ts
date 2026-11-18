'use server';

import { createClient, createServerSupabase } from './server';
import { requireApprovedCaller } from '../auth-checks';
import { READ_DENIED } from './queryErrors';

export async function getCurrentUserUid() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  return user?.id;
}

// Checks only the signed-in user, so the browser cannot test other email addresses.
export async function isSteward(): Promise<boolean> {
  const caller = await requireApprovedCaller(READ_DENIED);
  if (!caller.email) return false;
  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from('luperson')
    .select('id')
    .eq('email', caller.email)
    .maybeSingle();

  if (error) throw error;
  return !!data;
}
