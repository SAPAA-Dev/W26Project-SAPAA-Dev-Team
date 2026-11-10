import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { readAccessRequestStatus } from '@/lib/accessRequestStatus';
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

  const { data: termsRow } = request || requestError
    ? { data: null }
    : await supabase
        .from('access_terms')
        .select('version, term_one, term_two')
        .eq('is_active', true)
        .maybeSingle();

  const email = user.email ?? '';
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
  const terms: AccessTerms | null = termsRow
    ? {
        version: termsRow.version as number,
        termOne: termsRow.term_one as string,
        termTwo: termsRow.term_two as string,
      }
    : null;
  return (
    <AccessRequestClient
      userId={user.id}
      email={email}
      initialFullName={displayName(metadata, email)}
      providerLabel={providerLabel(user.app_metadata?.provider)}
      terms={terms}
      existingRequest={request}
      statusUnavailable={!!requestError}
    />
  );
}
