-- US 11.0.1. Apply only to the proof of concept database after certification types.
create table if not exists public.work_parties (
  id bigint generated always as identity primary key,
  work_order_id bigint not null references public.work_orders(id) on delete cascade,
  organization_id bigint not null references public.organizations(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  meeting_point text not null,
  hazard_briefing text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (char_length(btrim(meeting_point)) between 1 and 240),
  check (char_length(btrim(hazard_briefing)) between 1 and 1000)
);

alter table public.work_parties add column if not exists starts_on date;

create or replace function public.set_work_party_start_date()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  -- Keep this boundary in sync with the work party time conversion in webapp/lib/dates.ts.
  alberta_time_start constant timestamptz := timestamptz '2026-11-01 06:00:00+00';
begin
  new.starts_on := case when new.starts_at >= alberta_time_start
    then (new.starts_at at time zone interval '-06:00')::date
    else (new.starts_at at time zone 'America/Edmonton')::date
  end;
  return new;
end;
$$;

revoke all on function public.set_work_party_start_date() from public, anon, authenticated;
grant execute on function public.set_work_party_start_date() to service_role;

create or replace trigger set_work_party_start_date
before insert or update of starts_at, starts_on on public.work_parties
for each row execute function public.set_work_party_start_date();

-- The trigger fills the date for rows saved under the earlier SQL proposal.
update public.work_parties set starts_on = null where starts_on is null;
alter table public.work_parties alter column starts_on set not null;

do $$
begin
  if exists (
    select from pg_catalog.pg_index
    where indexrelid = to_regclass('public.work_parties_order_day_key') and indexprs is not null
  ) then
    drop index public.work_parties_order_day_key;
  end if;
end;
$$;

create unique index if not exists work_parties_order_day_key
  on public.work_parties (work_order_id, starts_on);
create index if not exists work_parties_organization_idx on public.work_parties (organization_id);
create index if not exists work_parties_end_idx on public.work_parties (ends_at);

create table if not exists public.work_party_roles (
  id bigint generated always as identity primary key,
  work_party_id bigint not null references public.work_parties(id) on delete cascade,
  role text not null check (role in ('leader', 'first_aider', 'chainsaw_operator', 'general_labourer')),
  spots integer not null check (spots between 1 and 9999),
  unique (work_party_id, role)
);

create table if not exists public.work_party_role_certificates (
  work_party_role_id bigint not null references public.work_party_roles(id) on delete cascade,
  certification_type_id bigint not null references public.certification_types(id),
  primary key (work_party_role_id, certification_type_id)
);

create index if not exists work_party_role_certificates_type_idx
  on public.work_party_role_certificates (certification_type_id);

alter table public.work_parties enable row level security;
alter table public.work_party_roles enable row level security;
alter table public.work_party_role_certificates enable row level security;
revoke all on public.work_parties, public.work_party_roles, public.work_party_role_certificates
  from anon, authenticated, public;
grant select, insert on public.work_parties, public.work_party_roles, public.work_party_role_certificates
  to service_role;
grant usage on sequence public.work_parties_id_seq, public.work_party_roles_id_seq to service_role;

create or replace function public.schedule_work_party(
  party_order_id bigint,
  party_organization_id bigint,
  actor_id uuid,
  party_starts_at timestamptz,
  party_ends_at timestamptz,
  party_meeting_point text,
  party_hazard_briefing text,
  party_roles jsonb
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_party_id bigint;
  new_role_id bigint;
  role_input jsonb;
  certificate_id bigint;
begin
  -- Keep the order, its site, and the membership valid until the write commits.
  perform 1
  from public.work_orders as work_order
  join public.sites_pa as site on site.id = work_order.site_id
  where work_order.id = party_order_id
    and work_order.kind = 'repair' and work_order.status = 'open'
    and site.organization_id = party_organization_id
    and site.archived_at is null and site.is_active is distinct from false
  for share of work_order, site;
  if not found then
    raise exception using errcode = 'PT409', message = 'The order is no longer available for scheduling.';
  end if;

  perform 1 from public.organization_admins
  where organization_id = party_organization_id and user_id = actor_id
  for key share;
  if not found then
    raise exception using errcode = 'PT403', message = 'You do not manage this organization.';
  end if;

  if not exists (
    select 1 from jsonb_array_elements(party_roles) as entry(role_input)
    where entry.role_input->>'role' = 'first_aider'
      and jsonb_array_length(entry.role_input->'certificateTypeIds') > 0
  ) then
    raise exception using errcode = '22023', message = 'The First Aider needs a certificate type.';
  end if;

  insert into public.work_parties (
    work_order_id, organization_id, created_by, starts_at, ends_at, meeting_point, hazard_briefing
  ) values (
    party_order_id, party_organization_id, actor_id, party_starts_at, party_ends_at,
    party_meeting_point, party_hazard_briefing
  ) returning id into new_party_id;

  for role_input in select value from jsonb_array_elements(party_roles) loop
    insert into public.work_party_roles (work_party_id, role, spots)
    values (new_party_id, role_input->>'role', (role_input->>'spots')::integer)
    returning id into new_role_id;

    for certificate_id in select value::bigint
      from jsonb_array_elements_text(role_input->'certificateTypeIds')
    loop
      perform 1 from public.certification_types
      where id = certificate_id and organization_id = party_organization_id
      for share;
      if not found then
        raise exception using errcode = 'PT400', message = 'Choose certificate types from this organization.';
      end if;

      insert into public.work_party_role_certificates (work_party_role_id, certification_type_id)
      values (new_role_id, certificate_id);
    end loop;
  end loop;

  return new_party_id;
end;
$$;

revoke all on function public.schedule_work_party(bigint, bigint, uuid, timestamptz, timestamptz, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.schedule_work_party(bigint, bigint, uuid, timestamptz, timestamptz, text, text, jsonb)
  to service_role;

notify pgrst, 'reload schema';
