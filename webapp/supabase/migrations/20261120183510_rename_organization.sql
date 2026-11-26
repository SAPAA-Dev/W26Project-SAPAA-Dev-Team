-- F023 (#521): proof of concept project only. Apply by hand after the organization
-- and Super-User migrations. Existing organization names are kept.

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
  if p_name = current_name then
    return;
  end if;

  if exists (select 1 from public.organizations where id <> p_id and lower(name) = folded_name) then
    raise exception 'An organization with that name already exists.' using errcode = 'PT409';
  end if;

  update public.organizations set name = p_name where id = p_id;
end;
$$;

revoke execute on function public.rename_organization(bigint, text, uuid) from public, anon, authenticated;
grant execute on function public.rename_organization(bigint, text, uuid) to service_role;

notify pgrst, 'reload schema';
