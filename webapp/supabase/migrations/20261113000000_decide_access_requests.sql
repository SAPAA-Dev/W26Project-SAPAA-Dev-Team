-- US 5.0.7: decide an access request and the account approval in one transaction. Safe to run twice. Service role only.
-- 'pending' is the Pending choice in Edit account. It moves the request back to pending and clears the decision,
-- so the request and the account flags cannot drift apart.

create or replace function public.decide_access_request(
  target_user_id uuid,
  decision text,
  admin_user_id uuid
) returns table (request_status text, decided_at timestamptz, already_decided boolean, has_request boolean)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  saved_request public.access_requests%rowtype;
  account_metadata jsonb;
  request_found boolean;
begin
  if decision is null or decision not in ('approved', 'rejected', 'pending') then
    raise exception 'The decision must be approved, rejected or pending.' using errcode = '22023';
  end if;
  if admin_user_id is null then
    raise exception 'The deciding admin is required.' using errcode = '22023';
  end if;
  -- The server checks the caller first. This check stops a wrong admin id from being recorded.
  if not exists (select 1 from auth.users as admin_account
    where admin_account.id = admin_user_id
      and admin_account.raw_app_meta_data ->> 'role' = 'admin'
      and admin_account.raw_app_meta_data -> 'authenticated' = 'true'::jsonb) then
    raise exception 'Only an approved admin can decide an access request.' using errcode = '42501';
  end if;

  select account.raw_app_meta_data into account_metadata
  from auth.users as account where account.id = target_user_id for update;
  if not found then
    raise exception 'The account was not found.' using errcode = 'P0002';
  end if;

  select * into saved_request from public.access_requests where user_id = target_user_id for update;
  request_found := found;

  -- Return early only when the request and the account flags both match the decision. An account
  -- that was moved back to Pending keeps an approved request, so a second approval must still write the flags.
  if (not request_found or saved_request.status = decision)
    and coalesce((account_metadata ->> 'authenticated')::boolean, false) = (decision = 'approved')
    and coalesce((account_metadata ->> 'access_rejected')::boolean, false) = (decision = 'rejected') then
    return query select decision, saved_request.decided_at, true, request_found;
    return;
  end if;

  -- The same status keeps the first decided_by and decided_at (AT8).
  if request_found and saved_request.status <> decision then
    update public.access_requests
    set status = decision,
        decided_by = case when decision = 'pending' then null else admin_user_id end,
        decided_at = case when decision = 'pending' then null else now() end
    where user_id = target_user_id
    returning * into saved_request;
  end if;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('authenticated', decision = 'approved', 'access_rejected', decision = 'rejected')
  where id = target_user_id;

  return query select decision, saved_request.decided_at, false, request_found;
end;
$function$;

revoke all on function public.decide_access_request(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.decide_access_request(uuid, text, uuid) to service_role;
grant update (status, decided_by, decided_at) on public.access_requests to service_role;

notify pgrst, 'reload schema';
