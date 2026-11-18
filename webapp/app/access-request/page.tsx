import { redirect } from 'next/navigation';
import { createAnonSupabase, createClient } from '@/utils/supabase/server';
import { readAccessRequestStatus } from '@/lib/accessRequestStatus';
import { readSavedSignupRequest } from '@/lib/accessRequestReasons';
import { readSignupConsent, retrySignupCleanup } from '@/lib/signupAccessRequest';
import AccessRequestClient from './AccessRequestClient';
import AccessRequestStatusCard from './AccessRequestStatusCard';

export const dynamic = 'force-dynamic';

export type AccessTerms = {
  version: number;
  termOne: string;
  termTwo: string;
};

function providerLabel(provider: unknown) {
  if (provider === 'google') return 'Google';
  if (provider === 'azure') return 'Microsoft';
  return null;
}

function displayName(metadata: Record<string, unknown>, email: string) {
  for (const key of ['full_name', 'name']) {
    const value = metadata[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return email.split('@')[0] ?? '';
}

export default async function AccessRequestPage() {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect('/login');
  }
  // An approved user continues into the app (US 5.0.6 AT8).
  if (user.app_metadata?.authenticated === true) {
    redirect('/sites');
  }

  const { request, error: requestError, tableMissing } = await readAccessRequestStatus(supabase, user);
  if (tableMissing) {
    return <AccessRequestStatusCard request={null} accountApproval />;
  }

  if (request?.createdAt) retrySignupCleanup(user);

  const { data: termsData, error: termsError } = request || requestError
    ? { data: null, error: null }
    : await createAnonSupabase().rpc('get_active_access_terms');

  const email = user.email ?? '';
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
  const termsRow = !termsError && Array.isArray(termsData) && termsData.length === 1
    ? termsData[0] : null;
  const terms: AccessTerms | null = termsRow
    && Number.isSafeInteger(termsRow.version) && termsRow.version > 0
    && typeof termsRow.term_one === 'string' && termsRow.term_one.trim()
    && typeof termsRow.term_two === 'string' && termsRow.term_two.trim()
    ? {
        version: termsRow.version,
        termOne: termsRow.term_one,
        termTwo: termsRow.term_two,
      }
    : null;
  return (
    <AccessRequestClient
      userId={user.id}
      email={email}
      initialFullName={displayName(metadata, email)}
      providerLabel={providerLabel(user.app_metadata?.provider)}
      terms={terms}
      savedSignupRequest={!request && !requestError ? readSavedSignupRequest(metadata) : null}
      signupConsentVersion={readSignupConsent(user)?.termsVersion}
      existingRequest={request}
      statusUnavailable={!!requestError}
    />
  );
}
