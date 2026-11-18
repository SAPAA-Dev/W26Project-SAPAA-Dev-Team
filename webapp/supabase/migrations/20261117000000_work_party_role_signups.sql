-- US 11.0.2. Apply only to the proof of concept database after the work party and certificate migrations.
-- No client policies are added: the server checks the session, then calls the function below.
create table if not exists public.work_party_role_signups (
  work_party_role_id bigint not null references public.work_party_roles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (work_party_role_id, user_id)
);

create index if not exists work_party_role_signups_user_idx on public.work_party_role_signups (user_id);

alter table public.work_party_role_signups enable row level security;
-- Only the function below writes a sign-up, so the server cannot skip the certificate and spot checks.
revoke all on public.work_party_role_signups from anon, authenticated, public, service_role;
grant select on public.work_party_role_signups to service_role;

create or replace function public.sign_up_for_work_party_role(p_party bigint, p_role text, p_actor uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  party_role public.work_party_roles;
  party_order_id bigint;
  party_date date;
  order_audience text;
  missing jsonb;
begin
  perform 1 from auth.users
  where id = p_actor and raw_app_meta_data -> 'authenticated' = 'true'::jsonb;
  if not found then
    raise exception using errcode = '42501', message = 'Your account is awaiting admin approval.';
  end if;

  -- The row lock makes a second sign-up for this role wait, so two people cannot take the last spot.
  select * into party_role from public.work_party_roles
  where work_party_id = p_party and role = p_role
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Work party role not found.';
  end if;

  select party.starts_on, work_order.id, work_order.audience
  into party_date, party_order_id, order_audience
  from public.work_parties as party
  join public.work_orders as work_order on work_order.id = party.work_order_id
  join public.sites_pa as site on site.id = work_order.site_id
  where party.id = p_party and party.ends_at > now()
    and work_order.kind = 'repair' and work_order.status = 'open' and work_order.deleted_at is null
    and site.archived_at is null and site.is_active is distinct from false
  for share of work_order, site;
  if not found then
    raise exception using errcode = 'PT409', message = 'This work party is no longer open for sign-up.';
  end if;

  -- An assigned-only order is open only to the people an admin assigned. Keep this rule the same
  -- as listOpenWorkOrders and clock-in in webapp/lib/api/v1/server/workClock.ts.
  if order_audience = 'assigned' and not exists (
    select 1
    from public.work_order_assignments as assignment
    join public.person_logins as login on login.person_id = assignment.person_id
    where assignment.work_order_id = party_order_id and login.auth_user_id = p_actor
  ) then
    raise exception using errcode = '42501',
      message = 'This work order is only for the people an admin assigned.';
  end if;

  if exists (
    select 1 from public.work_party_role_signups
    where work_party_role_id = party_role.id and user_id = p_actor
  ) then
    return jsonb_build_object('signed_up', true, 'missing_certifications', '[]'::jsonb);
  end if;

  -- Keep these rules the same as checkRoleCertifications in webapp/lib/poc/workPartyCertification.ts.
  select coalesce(jsonb_agg(distinct certificate_type.name order by certificate_type.name), '[]'::jsonb)
  into missing
  from public.work_party_role_certificates as requirement
  join public.certification_types as certificate_type on certificate_type.id = requirement.certification_type_id
  where requirement.work_party_role_id = party_role.id
    and not exists (
      select 1 from public.volunteer_certificates as certificate
      where certificate.user_id = p_actor
        and certificate.certification_type_id = requirement.certification_type_id
        and certificate.status = 'approved'
        and certificate.issue_date <= party_date
        and case
          when certificate.expiry_date is null then not certificate_type.expiry_required
          else certificate.expiry_date >= certificate.issue_date and certificate.expiry_date >= party_date
        end
    );
  if jsonb_array_length(missing) > 0 then
    return jsonb_build_object('signed_up', false, 'missing_certifications', missing);
  end if;

  if (select count(*) from public.work_party_role_signups where work_party_role_id = party_role.id)
    >= party_role.spots then
    raise exception using errcode = 'PT409', message = 'This role is full.';
  end if;

  insert into public.work_party_role_signups (work_party_role_id, user_id) values (party_role.id, p_actor);
  return jsonb_build_object('signed_up', true, 'missing_certifications', '[]'::jsonb);
end;
$$;

revoke all on function public.sign_up_for_work_party_role(bigint, text, uuid) from public, anon, authenticated;
grant execute on function public.sign_up_for_work_party_role(bigint, text, uuid) to service_role;

notify pgrst, 'reload schema';
