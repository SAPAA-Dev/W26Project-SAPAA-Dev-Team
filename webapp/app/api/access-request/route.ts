import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

const MAX_FULL_NAME = 200;
const MAX_PHONE = 40;
const MAX_REASON = 2000;
const MAX_OTHER_DETAILS = 2000;
const REQUEST_COLUMNS = 'id, status, created_at';

type AccessRequestSummaryRow = {
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
};

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function summary(row: AccessRequestSummaryRow) {
  return { status: row.status, createdAt: row.created_at };
}

// A text field is either absent, or text that is not empty after trim. An optional field with
// no value is stored as null, so the database check constraints and the form agree.
function readText(value: unknown, label: string, maximum: number, required: boolean): string | null {
  if (value === undefined || value === null) {
    if (required) throw new Error(`${label} is required.`);
    return null;
  }
  if (typeof value !== 'string') throw new Error(`${label} must be text.`);

  const trimmed = value.trim();
  if (!trimmed) {
    if (required) throw new Error(`${label} is required.`);
    return null;
  }
  if (trimmed.length > maximum) {
    throw new Error(`${label} must be ${maximum} characters or fewer.`);
  }
  return trimmed;
}

export async function POST(request: NextRequest) {
  // This route writes with the session client, so row level security limits the row to the
  // caller. The service role is not needed and is not used.
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    return errorResponse('Sign in to request access.', 401);
  }
  // An approved user has no access request to make (US 5.0.6 AT8). The page already sends an
  // approved user away, and this stops a direct call from making a stale pending row.
  if (user.app_metadata?.authenticated === true) {
    return errorResponse('Your account is already approved.', 409);
  }
  if (user.app_metadata?.access_rejected === true) {
    return errorResponse('Your request was rejected. Contact SAPAA if you think this is a mistake.', 403);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid access request.');
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return errorResponse('Invalid access request.', 400);
  }

  let fullName: string;
  let phone: string | null;
  let reason: string;
  let otherDetails: string | null;
  try {
    fullName = readText(body.fullName, 'Full name', MAX_FULL_NAME, true)!;
    phone = readText(body.phone, 'Phone', MAX_PHONE, false);
    reason = readText(body.reason, 'Reason for access', MAX_REASON, true)!;
    otherDetails = readText(body.otherDetails, 'Other details', MAX_OTHER_DETAILS, false);

    if (body.acceptedTermOne !== true || body.acceptedTermTwo !== true) {
      throw new Error('Accept both terms to continue.');
    }
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Invalid access request.', 400);
  }

  // The email is the address of the account. The body never supplies it, so an applicant cannot
  // file a request for another address.
  const email = user.email?.trim().toLowerCase();
  if (!email) {
    return errorResponse('Your sign-in provider did not give an email address.', 400);
  }

  const { data: terms, error: termsError } = await supabase
    .from('access_terms')
    .select('version')
    .eq('is_active', true)
    .maybeSingle();
  if (termsError) {
    // 42P01 is "table does not exist": the access-request migration is not applied yet.
    return termsError.code === '42P01'
      ? errorResponse('Access requests are not available yet.', 503)
      : errorResponse('Unable to read the access terms. Try again.', 500);
  }
  if (!terms) {
    return errorResponse('Access requests are not available yet.', 503);
  }

  // US 5.0.6 AT9: an existing request keeps its status. A second submit reports it instead of
  // adding a row or changing a decision.
  const { data: existing, error: existingError } = await supabase
    .from('access_requests')
    .select(REQUEST_COLUMNS)
    .eq('user_id', user.id)
    .maybeSingle();
  if (existingError) {
    return errorResponse('Unable to read your access request. Try again.', 500);
  }
  if (existing) {
    return NextResponse.json({
      request: summary(existing as AccessRequestSummaryRow),
      alreadySubmitted: true,
    });
  }

  const { data: inserted, error: insertError } = await supabase
    .from('access_requests')
    .insert({
      user_id: user.id,
      full_name: fullName,
      email,
      phone,
      reason,
      other_details: otherDetails,
      terms_version: terms.version,
    })
    .select(REQUEST_COLUMNS)
    .single();

  if (insertError) {
    // Two submits can race. The unique user_id makes the second one fail, so read the winner.
    if (insertError.code === '23505') {
      const { data: raced, error: racedError } = await supabase
        .from('access_requests')
        .select(REQUEST_COLUMNS)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!racedError && raced) {
        return NextResponse.json({
          request: summary(raced as AccessRequestSummaryRow),
          alreadySubmitted: true,
        });
      }
    }
    return errorResponse('Unable to save your access request. Try again.', 500);
  }

  return NextResponse.json({ request: summary(inserted as AccessRequestSummaryRow) }, { status: 201 });
}
