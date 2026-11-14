-- F005 (#474): the name typed during registration must reach the person record that the login
-- belongs to, so the profile shows it after approval. Before this, the person kept the provider
-- name or the email prefix, and the typed name stayed only on the access request.
--
-- The update is inside submit_access_request, so the request and the name are saved together.
-- It uses person_logins for the applicant's own login, so it cannot change another person.
-- left(..., 29) matches the people.display_name check in 20261004000000_create_user_model.sql.
-- A human runs this file in the Supabase dashboard after 20261108000000_person_identity.sql and
-- 20261110020000_manage_access_terms.sql. It is safe to run twice.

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

  -- F005 (#474): only the person of this login, and only when it is still an active person.
  -- Write the name only when this call created the request. A second tab can lose the insert
  -- conflict; it must not replace the name that the first accepted request saved.
  if inserted then
    update public.people as person
       set display_name = left(btrim(applicant_full_name), 29)
     where person.id = (select login.person_id from public.person_logins as login
                         where login.auth_user_id = applicant_user_id)
       and person.merged_into is null
       and length(btrim(applicant_full_name)) > 0;
  end if;

  return query select saved_request.id, saved_request.status, saved_request.created_at, not inserted;
end;
$function$;

notify pgrst, 'reload schema';
