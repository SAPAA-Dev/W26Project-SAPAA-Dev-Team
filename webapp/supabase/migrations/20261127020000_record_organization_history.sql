-- #546: proof of concept project only. Apply by hand after the F023 (#521) organization rename
-- and removal migrations. Each successful rename or removal writes one history row in the same
-- transaction as the change, so a refused or failed call leaves no row.

-- organization_id has no foreign key: the row must stay after the organization is removed.
-- actor has no foreign key: the row must stay after the login is removed.
create table if not exists public.organization_history (
  id bigint generated always as identity primary key,
  organization_id bigint not null,
  action text not null check (action in ('rename', 'remove')),
  previous_name text not null,
  new_name text,
  actor uuid not null,
  created_at timestamptz not null default now(),
  constraint organization_history_new_name_check check ((action = 'rename') = (new_name is not null))
);

create index if not exists organization_history_organization_idx
  on public.organization_history (organization_id, created_at);

-- Same access as person_identity_log: no client access. The server reads with the service role
-- after it checks that the caller is a Super-User. Only the functions below write rows.
alter table public.organization_history enable row level security;
revoke all on public.organization_history from public, anon, authenticated, service_role;
grant select on public.organization_history to service_role;

create or replace function public.remove_unlinked_organization(p_id bigint, p_actor uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  current_name text;
begin
  if not public.login_is_approved_admin(p_actor) or not public.actor_is_super_user(p_actor) then
    raise exception 'Only a Super-User can change an organization.' using errcode = 'PT403';
  end if;

  -- Lock the parent before checking links. A new foreign key reference must wait for this lock.
  select name into current_name from public.organizations where id = p_id for update;
  if not found then
    raise exception 'Organization not found.' using errcode = 'PT404';
  end if;

  if exists (select 1 from public.sites_pa where organization_id = p_id)
     or exists (select 1 from public.organization_admins where organization_id = p_id)
     or exists (select 1 from public.certification_types where organization_id = p_id)
     or exists (select 1 from public.work_parties where organization_id = p_id) then
    raise exception 'This organization still has linked sites, administrators, certification types, or work parties.'
      using errcode = 'PT409';
  end if;

  delete from public.organizations where id = p_id;
  insert into public.organization_history (organization_id, action, previous_name, actor)
  values (p_id, 'remove', current_name, p_actor);
end;
$$;

create or replace function public.rename_organization(p_id bigint, p_name text, p_actor uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  current_name text;
  folded_name text := lower(p_name);
begin
  if not public.login_is_approved_admin(p_actor) or not public.actor_is_super_user(p_actor) then
    raise exception 'Only a Super-User can change an organization.' using errcode = 'PT403';
  end if;

  if p_name is null or p_name ~ '^[[:space:]]|[[:space:]]$' or char_length(p_name) not between 1 and 200 then
    raise exception 'Enter an organization name of 1 to 200 characters.' using errcode = 'PT400';
  end if;

  -- Renames to the same folded name must check for duplicates one at a time.
  perform pg_advisory_xact_lock(hashtextextended(folded_name, 521));

  select name into current_name from public.organizations where id = p_id for update;
  if not found then
    raise exception 'Organization not found.' using errcode = 'PT404';
  end if;
  -- An unchanged name is not a rename and records nothing.
  if p_name = current_name then
    return;
  end if;

  if exists (select 1 from public.organizations where id <> p_id and lower(name) = folded_name) then
    raise exception 'An organization with that name already exists.' using errcode = 'PT409';
  end if;

  update public.organizations set name = p_name where id = p_id;
  insert into public.organization_history (organization_id, action, previous_name, new_name, actor)
  values (p_id, 'rename', current_name, p_name, p_actor);
end;
$$;

revoke execute on function public.remove_unlinked_organization(bigint, uuid) from public, anon, authenticated;
grant execute on function public.remove_unlinked_organization(bigint, uuid) to service_role;
revoke execute on function public.rename_organization(bigint, text, uuid) from public, anon, authenticated;
grant execute on function public.rename_organization(bigint, text, uuid) to service_role;

notify pgrst, 'reload schema';
