import 'server-only';

import { validateAccessRequest, type SavedSignupRequest } from '@/lib/accessRequestReasons';
import { readAccessRequestStatus } from '@/lib/accessRequestStatus';
import { readSignupConsent, retrySignupCleanup, clearSignupRequest } from '@/lib/signupAccessRequest';
import type { User } from '@supabase/supabase-js';
import { createClient, createServerSupabase } from '@/utils/supabase/server';

type RequestStatus = 'pending' | 'approved' | 'rejected';

export type AccessRequestSubmissionResult =
  | { status: 200 | 201; request: { status: RequestStatus; createdAt: string }; alreadySubmitted: boolean }
  | { status: 400 | 401 | 403 | 409 | 503; error: string; code?: 'TERMS_CHANGED' | 'SIGNUP_CONSENT_UNAVAILABLE' };

export async function submitAccessRequest(value: unknown): Promise<AccessRequestSubmissionResult> {
  let user: User;
  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return { status: 401, error: 'Sign in to request access.' };
    user = data.user;
  } catch {
    return { status: 503, error: 'The request could not be confirmed. Try again.' };
  }
  if (user.app_metadata?.authenticated === true) return { status: 409, error: 'Your account is already approved.' };
  if (user.app_metadata?.access_rejected === true) {
    return { status: 403, error: 'Your request was rejected. Contact SAPAA if you think this is a mistake.' };
  }

  const email = user.email?.trim().toLowerCase();
  if (!email || email.length > 320) return { status: 400, error: 'Your sign-in provider did not give a valid email address.' };
  let request: SavedSignupRequest;
  try {
    request = validateAccessRequest(value);
  } catch (error) {
    return { status: 400, error: error instanceof Error ? error.message : 'Invalid access request.' };
  }

  const useSignupConsent = (value as Record<string, unknown>).useSignupConsent === true;
  const consent = useSignupConsent ? readSignupConsent(user) : null;
  if (useSignupConsent && consent?.termsVersion !== request.termsVersion) {
    // Another tab can save the request and clear consent while this form is still open.
    try {
      const { request: existingRequest, error } = await readAccessRequestStatus(supabase, user);
      if (error) return { status: 503, error: 'The request could not be confirmed. Try again.' };
      if (existingRequest?.createdAt) {
        retrySignupCleanup(user);
        return { status: 200, request: { ...existingRequest, createdAt: existingRequest.createdAt }, alreadySubmitted: true };
      }
    } catch {
      return { status: 503, error: 'The request could not be confirmed. Try again.' };
    }
    return {
      status: 409,
      code: 'SIGNUP_CONSENT_UNAVAILABLE',
      error: 'Review and accept the current terms.',
    };
  }

  try {
    const service = createServerSupabase();
    const parameters = {
      expected_version: request.termsVersion,
      applicant_user_id: user.id,
      applicant_email: email,
      applicant_full_name: request.fullName,
      // Older clients can still send a phone number. The profile collects it after approval.
      applicant_phone: null,
      applicant_reason: request.reason,
      applicant_other_details: request.otherDetails || null,
    };
    const { data, error } = consent
      ? await service.rpc('submit_email_access_request', { ...parameters, signup_accepted_at: consent.acceptedAt })
      : await service.rpc('submit_access_request', parameters);
    if (error?.code === '40001') {
      return { status: 409, code: 'TERMS_CHANGED', error: 'The terms changed. Review and accept the current terms.' };
    }
    const row = Array.isArray(data) && data.length === 1 ? data[0] : null;
    if (error || !row || !['pending', 'approved', 'rejected'].includes(row.request_status)
      || typeof row.request_created_at !== 'string' || typeof row.already_submitted !== 'boolean') {
      return { status: 503, error: 'The request could not be confirmed. Try again.' };
    }
    if (!await clearSignupRequest(user)) retrySignupCleanup(user);
    return {
      status: row.already_submitted ? 200 : 201,
      request: { status: row.request_status as RequestStatus, createdAt: row.request_created_at },
      alreadySubmitted: row.already_submitted,
    };
  } catch {
    return { status: 503, error: 'The request could not be confirmed. Try again.' };
  }
}
