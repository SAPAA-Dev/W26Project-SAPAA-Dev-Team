/**
 * @jest-environment node
 */
// #427: an applicant must not be able to insert an access request with another person's email.
// Runs on a REAL local Supabase, not mocks. Skipped unless SUPABASE_LOCAL_URL is set.
// Run with `npm run test:db -- --runInBand` after `supabase start` and after
// 20261106030000_bind_access_request_email.sql is applied.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const localUrl = process.env.SUPABASE_LOCAL_URL;
const describeDb = localUrl ? describe : describe.skip;
const options = { auth: { persistSession: false, autoRefreshToken: false } };

describeDb('access request email binding (#427)', () => {
  let seed: Record<string, string>;
  let service: SupabaseClient;
  let applicant: SupabaseClient;
  let userId: string;
  let termsVersion: number;

  beforeAll(async () => {
    const out = execFileSync('node', [path.join(__dirname, '../../scripts/e2e_seed.js')], { encoding: 'utf8' });
    seed = Object.fromEntries(
      out.trim().split('\n').map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
    );
    expect(seed.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, '')).toBe(localUrl!.replace(/\/$/, ''));

    service = createClient(seed.NEXT_PUBLIC_SUPABASE_URL, seed.SUPABASE_SECRET, options);
    applicant = createClient(seed.NEXT_PUBLIC_SUPABASE_URL, seed.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, options);

    const { error: signInError } = await applicant.auth.signInWithPassword({
      email: seed.CYPRESS_UNAPPROVED_EMAIL,
      password: seed.CYPRESS_UNAPPROVED_PASSWORD,
    });
    if (signInError) throw signInError;
    const { data: { user } } = await applicant.auth.getUser();
    userId = user!.id;

    const { data: terms, error: termsError } = await service
      .from('access_terms')
      .select('version')
      .eq('is_active', true)
      .single();
    if (termsError) throw termsError;
    termsVersion = terms!.version;
  }, 60_000);

  beforeEach(async () => {
    await service.from('access_requests').delete().eq('user_id', userId);
  });

  afterAll(async () => {
    await service.from('access_requests').delete().eq('user_id', userId);
  });

  const request = (email: string) => ({
    user_id: userId,
    full_name: 'Email Binding Test',
    email,
    phone: null,
    reason: 'Current SAPAA Member',
    other_details: null,
    terms_version: termsVersion,
  });

  it('deny: an applicant cannot insert a request with another email', async () => {
    const { error } = await applicant.from('access_requests').insert(request('someone-else@example.com'));
    expect(error?.code).toBe('42501');
  });

  it('allow: an applicant can insert a request with their own email', async () => {
    const { error } = await applicant.from('access_requests').insert(request(seed.CYPRESS_UNAPPROVED_EMAIL));
    expect(error).toBeNull();
  });
});
