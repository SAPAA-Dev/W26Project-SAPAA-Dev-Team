-- US 5.0.5 AT6. Apply after 20261112000000_save_access_request_name.sql.
-- Keep the active-terms check and linked-person update in submit_access_request.
-- Store the earlier consent time in the same transaction as a new request.
begin;

create or replace function public.submit_email_access_request(
  expected_version bigint,
  applicant_user_id uuid,
  applicant_email text,
  applicant_full_name text,
  applicant_phone text,
  applicant_reason text,
  applicant_other_details text,
  signup_accepted_at timestamptz
) returns table (
  request_id bigint,
  request_status text,
  request_created_at timestamptz,
  already_submitted boolean
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  saved_request record;
begin
  if signup_accepted_at is null or signup_accepted_at > pg_catalog.statement_timestamp() then
    raise exception 'The sign-up acceptance time is invalid.' using errcode = '22023';
  end if;

  if not exists (
    select 1 from auth.users as account
    where account.id = applicant_user_id
      and pg_catalog.lower(account.email) = pg_catalog.lower(applicant_email)
      and account.email_confirmed_at is not null
  ) then
    raise exception 'The applicant must verify their email.' using errcode = '42501';
  end if;

  select submitted.* into strict saved_request
  from public.submit_access_request(
    expected_version, applicant_user_id, applicant_email, applicant_full_name,
    applicant_phone, applicant_reason, applicant_other_details
  ) as submitted;

  if not saved_request.already_submitted then
    update public.access_requests as request
    set accepted_at = signup_accepted_at
    where request.id = saved_request.request_id and request.user_id = applicant_user_id;
  end if;

  return query
    select saved_request.request_id, saved_request.request_status,
           saved_request.request_created_at, saved_request.already_submitted;
end;
$function$;

revoke all on function public.submit_email_access_request(
  bigint, uuid, text, text, text, text, text, timestamptz
) from public, anon, authenticated;
grant execute on function public.submit_email_access_request(
  bigint, uuid, text, text, text, text, text, timestamptz
) to service_role;

notify pgrst, 'reload schema';

commit;
