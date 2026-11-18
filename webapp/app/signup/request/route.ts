import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { validateAccessRequest, type SavedSignupRequest } from '@/lib/accessRequestReasons';
import { createAnonSupabase, createClient, createServerSupabase } from '@/utils/supabase/server';

function failure(error: string, status: number, code?: 'TERMS_CHANGED') {
  return NextResponse.json({ success: false, error, ...(code && { code }) }, { status });
}

export async function POST(request: NextRequest) {
  const contentType = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (contentType !== 'application/json') return failure('Send the sign-up as JSON.', 415);

  let email: string;
  let password: string;
  let accessRequest: SavedSignupRequest;
  try {
    const input: unknown = await request.json();
    if (!input || typeof input !== 'object' || Array.isArray(input)) return failure('Invalid sign-up.', 400);
    const values = input as Record<string, unknown>;
    email = typeof values.email === 'string' ? values.email.trim().toLowerCase() : '';
    password = typeof values.password === 'string' ? values.password : '';
    if (!email.includes('@') || email.length > 320) return failure('Please enter a valid email', 400);
    if (password.length < 6) return failure('Password must be at least 6 characters', 400);
    accessRequest = validateAccessRequest(values.accessRequest);
  } catch (error) {
    return failure(error instanceof SyntaxError ? 'Invalid sign-up.' : (error as Error).message, 400);
  }

  try {
    const { data: terms, error: termsError } = await createAnonSupabase().rpc('get_active_access_terms');
    if (termsError || !Array.isArray(terms) || terms.length !== 1 || !Number.isSafeInteger(terms[0]?.version)) {
      return failure('The access terms are not available. Try again later.', 503);
    }
    if (terms[0].version !== accessRequest.termsVersion) {
      return failure('The terms changed. Review and accept the current terms.', 409, 'TERMS_CHANGED');
    }

    const acceptedAt = new Date().toISOString();
    const signupAttempt = randomUUID();
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: new URL('/auth/confirm', request.url).href,
        data: {
          full_name: accessRequest.fullName,
          access_request: { ...accessRequest, signupAttempt },
        },
      },
    });
    if (error) return failure(error.message, error.status === 429 ? 429 : 400);
    const user = data.user;
    if (!user) return failure('Sign-up failed. Try again.', 503);

    // An existing account can return an obfuscated user. Only the account created
    // by this call can receive the server's consent record.
    if (user.identities?.length && user.user_metadata?.access_request?.signupAttempt === signupAttempt) {
      const { error: consentError } = await createServerSupabase().auth.admin.updateUserById(user.id, {
        app_metadata: { signup_access_consent: { email, termsVersion: accessRequest.termsVersion, acceptedAt } },
      });
      if (consentError) {
        return failure('Check your email for the verification link. Then sign in and accept the current terms to send your request.', 503);
      }
    }

    return NextResponse.json({ success: true, needsConfirmation: !data.session });
  } catch {
    return failure('Sign-up could not be confirmed. Check your email before you try again.', 503);
  }
}
