import 'server-only';

import type { User } from '@supabase/supabase-js';
import { after } from 'next/server';
import { createServerSupabase } from '@/utils/supabase/server';

export function readSignupConsent(user: User): { termsVersion: number; acceptedAt: string } | null {
  const consent: unknown = user.app_metadata?.signup_access_consent;
  if (!user.email_confirmed_at || !user.email || !consent || typeof consent !== 'object') return null;

  const { email, termsVersion, acceptedAt } = consent as Record<string, unknown>;
  if (email !== user.email.trim().toLowerCase()
    || typeof termsVersion !== 'number' || !Number.isSafeInteger(termsVersion) || termsVersion < 1
    || typeof acceptedAt !== 'string') return null;
  const timestamp = Date.parse(acceptedAt);
  return Number.isFinite(timestamp) && timestamp <= Date.now() ? { termsVersion, acceptedAt } : null;
}

function hasSignupRequest(user: User): boolean {
  return user.user_metadata?.access_request != null || user.app_metadata?.signup_access_consent != null;
}

export async function clearSignupRequest(user: User): Promise<boolean> {
  if (!hasSignupRequest(user)) return true;

  try {
    const { error } = await createServerSupabase().auth.admin.updateUserById(user.id, {
      user_metadata: { access_request: null },
      app_metadata: { signup_access_consent: null },
    });
    return !error;
  } catch {
    return false;
  }
}

export function retrySignupCleanup(user: User) {
  if (hasSignupRequest(user)) {
    after(async () => {
      if (!await clearSignupRequest(user)) console.warn('Could not clear saved sign-up answers.');
    });
  }
}
