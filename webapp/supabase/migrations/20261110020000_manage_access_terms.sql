-- US 5.0.8: publish access terms as versions, read only the active version, and save a request
-- against the version that the applicant saw. docs/proposed-access-terms-contract.md has the
-- rationale. Apply after 20261106000000, 20261106030000 and 20261107010000, and together with the
-- app code of PR #407: this file removes the direct table reads and writes that the old code uses.
-- A human runs this file in the Supabase dashboard. Every step is safe to run twice.

do $block$
begin
  if not exists (select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.access_terms'::regclass and conname = 'access_terms_length_check') then
    alter table public.access_terms add constraint access_terms_length_check
      check (char_length(term_one) between 1 and 20000 and char_length(term_two) between 1 and 20000);
  end if;
end;
$block$;

-- An applicant accepted the text of a version, so that text must not change (AT4). Only the
-- active flag of an old version changes when a new version is published.
create or replace function public.keep_access_terms_text()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.version is distinct from old.version
     or new.term_one is distinct from old.term_one
     or new.term_two is distinct from old.term_two then
    raise exception 'A published access terms version cannot change. Publish a new version.'
      using errcode = '55000';
  end if;
  return new;
end;
$function$;

drop trigger if exists access_terms_keep_text on public.access_terms;
create trigger access_terms_keep_text
  before update on public.access_terms
  for each row execute function public.keep_access_terms_text();

-- Applicants read the active terms through get_active_access_terms only.
drop policy if exists "access terms are visible to signed-in users" on public.access_terms;
revoke select on public.access_terms from public, anon, authenticated;
grant select, insert, update on public.access_terms to service_role;
grant usage, select on sequence public.access_terms_id_seq to service_role;

create or replace function public.get_active_access_terms()
returns table (version bigint, term_one text, term_two text)
language sql
stable
security definer
set search_path = ''
as $function$
  select terms.version::bigint, terms.term_one, terms.term_two
  from public.access_terms as terms
  where terms.is_active = true;
$function$;

revoke all on function public.get_active_access_terms() from public;
grant execute on function public.get_active_access_terms() to anon, authenticated, service_role;

create or replace function public.publish_access_terms(
  expected_version bigint,
  new_term_one text,
  new_term_two text,
  editor_user_id uuid
) returns bigint
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  current_version integer;
  new_version integer;
begin
  if editor_user_id is null or new_term_one is null or new_term_two is null
     or new_term_one !~ '[^[:space:]]' or new_term_two !~ '[^[:space:]]' then
    raise exception 'Both terms and the editor are required.' using errcode = '22023';
  end if;
  if char_length(btrim(new_term_one)) > 20000 or char_length(btrim(new_term_two)) > 20000 then
    raise exception 'Each access term must be 20000 characters or fewer.' using errcode = '22001';
  end if;

  select version into current_version
  from public.access_terms
  where is_active = true
  for update;

  if not found or current_version is distinct from expected_version then
    raise exception 'The access terms changed. Reload and try again.' using errcode = '40001';
  end if;

  select max(version) + 1 into new_version from public.access_terms;
  update public.access_terms set is_active = false where version = current_version;
  insert into public.access_terms (version, term_one, term_two, is_active, updated_by)
  values (new_version, btrim(new_term_one), btrim(new_term_two), true, editor_user_id);
  return new_version;
end;
$function$;

revoke all on function public.publish_access_terms(bigint, text, text, uuid) from public, anon, authenticated;
grant execute on function public.publish_access_terms(bigint, text, text, uuid) to service_role;

-- Request writes use submit_access_request, so a client cannot skip the version lock. The
-- #427 insert policy stays in place in case a later grant restores direct inserts.
revoke insert on public.access_requests from public, anon, authenticated;
revoke insert (user_id, full_name, email, phone, reason, other_details, terms_version)
  on public.access_requests from public, anon, authenticated;
grant select, insert on public.access_requests to service_role;
grant usage, select on sequence public.access_requests_id_seq to service_role;

-- Security definer so the function can compare the email with the account in auth.users, the
-- same binding that #427 adds to the insert policy. Only the service role can execute it.
create or replace function public.submit_access_request(
  expected_version bigint,
  applicant_user_id uuid,
  applicant_email text,
  applicant_full_name text,
  applicant_phone text,
  applicant_reason text,
  applicant_other_details text
) returns table (request_id bigint, request_status text, request_created_at timestamptz, already_submitted boolean)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  active_version integer;
  saved_request public.access_requests%rowtype;
  inserted boolean := false;
begin
  if applicant_user_id is null then
    raise exception 'The applicant is required.' using errcode = '22023';
  end if;
  if not exists (select 1 from auth.users as account
    where account.id = applicant_user_id and lower(account.email) = lower(applicant_email)) then
    raise exception 'The email must be the email of the account.' using errcode = '42501';
  end if;

  select * into saved_request from public.access_requests where user_id = applicant_user_id;
  if found then
    return query select saved_request.id, saved_request.status, saved_request.created_at, true;
    return;
  end if;

  select version into active_version
  from public.access_terms where is_active = true for share;
  if not found or active_version is distinct from expected_version then
    raise exception 'The access terms changed. Accept the current terms.' using errcode = '40001';
  end if;

  insert into public.access_requests (user_id, email, full_name, phone, reason, other_details, terms_version)
  values (applicant_user_id, applicant_email, applicant_full_name, applicant_phone,
          applicant_reason, applicant_other_details, active_version)
  on conflict (user_id) do nothing
  returning * into saved_request;
  inserted := found;

  if not inserted then
    select * into saved_request from public.access_requests where user_id = applicant_user_id;
  end if;
  if not found then
    raise exception 'The request could not be saved.' using errcode = 'P0002';
  end if;
  return query select saved_request.id, saved_request.status, saved_request.created_at, not inserted;
end;
$function$;

revoke all on function public.submit_access_request(bigint, uuid, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_access_request(bigint, uuid, text, text, text, text, text)
  to service_role;

notify pgrst, 'reload schema';
