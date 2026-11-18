/**
 * @jest-environment node
 */
// #427: direct client writes are blocked; the server function binds the request to the account email.
// Runs on a REAL local Supabase, not mocks. Skipped unless SUPABASE_LOCAL_URL is set.
// Run with `npm run test:db -- --runInBand` after `supabase start` and after
// 20261116180000_record_email_access_request_consent.sql is applied.
import { randomUUID } from 'node:crypto';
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

  const submit = (email: string) => service.rpc('submit_access_request', {
    expected_version: termsVersion,
    applicant_user_id: userId,
    applicant_email: email,
    applicant_full_name: 'Email Binding Test',
    applicant_phone: null,
    applicant_reason: 'Current SAPAA Member',
    applicant_other_details: null,
  });

  it('(5.0.6 AT3) denies a direct client insert with another email', async () => {
    const { error } = await applicant.from('access_requests').insert(request('someone-else@example.com'));
    expect(error?.code).toBe('42501');
  });

  it('(5.0.6 AT3) denies a direct client insert with the account email', async () => {
    const { error } = await applicant.from('access_requests').insert(request(seed.CYPRESS_UNAPPROVED_EMAIL));
    expect(error?.code).toBe('42501');
  });

  it('(5.0.6 AT3) refuses another email through the server function without saving a request', async () => {
    const { error } = await submit('someone-else@example.com');
    expect(error?.code).toBe('42501');
    const saved = await service.from('access_requests').select('id').eq('user_id', userId);
    expect(saved.error).toBeNull();
    expect(saved.data).toEqual([]);
  });

  it('(5.0.6 AT3) saves the account email and accepted terms through the server function', async () => {
    const { data, error } = await submit(seed.CYPRESS_UNAPPROVED_EMAIL);
    expect(error).toBeNull();
    expect(data).toEqual([expect.objectContaining({ request_status: 'pending', already_submitted: false })]);
    const saved = await service.from('access_requests').select('user_id, email, terms_version').eq('user_id', userId).single();
    expect(saved.error).toBeNull();
    expect(saved.data).toEqual({ user_id: userId, email: seed.CYPRESS_UNAPPROVED_EMAIL, terms_version: termsVersion });
  });

  it('(5.0.5 AT6) stores the earlier acceptance time and keeps it on a duplicate submission', async () => {
    const acceptedAt = new Date(Date.now() - 86400000).toISOString();
    const email = seed.CYPRESS_UNAPPROVED_EMAIL;
    const submitEmailRequest = (time: string, client = service) => client.rpc('submit_email_access_request', {
      expected_version: termsVersion,
      applicant_user_id: userId,
      applicant_email: email,
      applicant_full_name: 'Email Binding Test',
      applicant_phone: null,
      applicant_reason: 'Current SAPAA Member',
      applicant_other_details: null,
      signup_accepted_at: time,
    });

    const unauthorized = await submitEmailRequest(acceptedAt, applicant);
    expect(unauthorized.error?.code).toBe('42501');

    const future = await submitEmailRequest(new Date(Date.now() + 86400000).toISOString());
    expect(future.error?.code).toBe('22023');

    const inserted = await submitEmailRequest(acceptedAt);
    expect(inserted.error).toBeNull();
    expect(inserted.data).toEqual([expect.objectContaining({ already_submitted: false })]);
    const duplicate = await submitEmailRequest(new Date().toISOString());
    expect(duplicate.error).toBeNull();
    expect(duplicate.data).toEqual([expect.objectContaining({ already_submitted: true })]);

    const stored = await service.from('access_requests').select('accepted_at, terms_version').eq('user_id', userId).single();
    expect(stored.error).toBeNull();
    expect(new Date(stored.data!.accepted_at).toISOString()).toBe(acceptedAt);
    expect(stored.data!.terms_version).toBe(termsVersion);
  });

  it('(5.0.5 AT9) limits request status to its applicant and denies reads of private details', async () => {
    const inserted = await submit(seed.CYPRESS_UNAPPROVED_EMAIL);
    expect(inserted.error).toBeNull();

    const password = randomUUID();
    const email = `access-request-${randomUUID()}@example.test`;
    const otherAccount = await service.auth.admin.createUser({ email, password, email_confirm: true });
    if (otherAccount.error) throw otherAccount.error;
    const otherUserId = otherAccount.data.user!.id;
    try {
      const privateColumns = 'full_name, email, phone, reason, other_details';
      const ownStatus = await applicant.from('access_requests').select('status').eq('user_id', userId).single();
      expect(ownStatus.error).toBeNull();
      expect(ownStatus.data).toEqual({ status: 'pending' });
      const ownDetails = await applicant.from('access_requests').select(privateColumns).eq('user_id', userId);
      expect(ownDetails.error?.code).toBe('42501');

      for (const credentials of [
        { email, password },
        { email: seed.CYPRESS_STEWARD_EMAIL, password: seed.CYPRESS_STEWARD_PASSWORD },
      ]) {
        const reader = createClient(localUrl!, seed.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, options);
        const signIn = await reader.auth.signInWithPassword(credentials);
        if (signIn.error) throw signIn.error;
        const status = await reader.from('access_requests').select('status').eq('user_id', userId);
        expect(status.error).toBeNull();
        expect(status.data).toEqual([]);
        const details = await reader.from('access_requests').select(privateColumns).eq('user_id', userId);
        expect(details.error?.code).toBe('42501');
      }
    } finally {
      await service.auth.admin.deleteUser(otherUserId);
    }
  });

});
