import 'server-only';

import { isAccessReason } from '@/lib/accessRequestReasons';
import type { User } from '@supabase/supabase-js';
import { createClient, createServerSupabase } from '@/utils/supabase/server';

type RequestStatus = 'pending' | 'approved' | 'rejected';

export type AccessRequestSubmissionResult =
  | { status: 200 | 201; request: { status: RequestStatus; createdAt: string }; alreadySubmitted: boolean }
  | { status: 400 | 401 | 403 | 409 | 503; error: string; code?: 'TERMS_CHANGED' };

function text(value: unknown, label: string, maximum: number, required: boolean): string | null {
  if (value === undefined || value === null) {
    if (required) throw new Error(`${label} is required.`);
    return null;
  }
  if (typeof value !== 'string') throw new Error(`${label} must be text.`);
  const result = value.trim();
  if (!result) {
    if (required) throw new Error(`${label} is required.`);
    return null;
  }
  if (result.length > maximum) throw new Error(`${label} must be ${maximum} characters or fewer.`);
  return result;
}

export async function submitAccessRequest(value: unknown): Promise<AccessRequestSubmissionResult> {
  let user: User;
  try {
    const supabase = await createClient();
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
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { status: 400, error: 'Invalid access request.' };
  const input = value as Record<string, unknown>;

  let fullName: string;
  let reason: string;
  let otherDetails: string | null;
  let termsVersion: number;
  try {
    fullName = text(input.fullName, 'Full name', 200, true)!;
    reason = text(input.reason, 'Reason for access', 2000, true)!;
    otherDetails = text(input.otherDetails, 'Other details', 2000, false);
    if (!isAccessReason(reason)) {
      throw new Error('Choose a valid reason for access.');
    }
    if (reason === 'Other' && !otherDetails) {
      throw new Error('Enter other details for your reason for access.');
    }
    if (input.acceptedTermOne !== true || input.acceptedTermTwo !== true) {
      throw new Error('Accept both terms to continue.');
    }
    if (typeof input.termsVersion !== 'number' || !Number.isSafeInteger(input.termsVersion) || input.termsVersion < 1) {
      throw new Error('Reload and accept the current terms.');
    }
    termsVersion = input.termsVersion;
  } catch (error) {
    return { status: 400, error: error instanceof Error ? error.message : 'Invalid access request.' };
  }

  try {
    const { data, error } = await createServerSupabase().rpc('submit_access_request', {
      expected_version: termsVersion,
      applicant_user_id: user.id,
      applicant_email: email,
      applicant_full_name: fullName,
      // F005 (#474): registration no longer asks for a phone number. The profile collects it
      // after approval. A draft or client that still sends a phone has that value dropped.
      applicant_phone: null,
      applicant_reason: reason,
      applicant_other_details: otherDetails,
    });
    if (error?.code === '40001') {
      return { status: 409, code: 'TERMS_CHANGED', error: 'The terms changed. Review and accept the current terms.' };
    }
    const row = Array.isArray(data) && data.length === 1 ? data[0] : null;
    if (error || !row || !['pending', 'approved', 'rejected'].includes(row.request_status)
      || typeof row.request_created_at !== 'string' || typeof row.already_submitted !== 'boolean') {
      return { status: 503, error: 'The request could not be confirmed. Try again.' };
    }
    return {
      status: row.already_submitted ? 200 : 201,
      request: { status: row.request_status as RequestStatus, createdAt: row.request_created_at },
      alreadySubmitted: row.already_submitted,
    };
  } catch {
    return { status: 503, error: 'The request could not be confirmed. Try again.' };
  }
}
