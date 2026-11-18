import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { readAccessRequestStatus } from '@/lib/accessRequestStatus';
import { readSavedSignupRequest } from '@/lib/accessRequestReasons';
import { retrySignupCleanup } from '@/lib/signupAccessRequest';
import AccessRequestStatusCard from '@/app/access-request/AccessRequestStatusCard';

export default async function SitesLayout() {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect('/login');
  if (user.app_metadata?.authenticated === true) redirect('/v2/sites');

  const { request, error, tableMissing } = await readAccessRequestStatus(supabase, user);
  if (!request && !error && !tableMissing && readSavedSignupRequest(user.user_metadata)) redirect('/access-request');
  if (request?.createdAt) retrySignupCleanup(user);
  // Older databases still use account approval before the request table is deployed.
  const statusUnavailable = !!error && !tableMissing;
  return <AccessRequestStatusCard request={request} statusUnavailable={statusUnavailable} accountApproval />;
}
