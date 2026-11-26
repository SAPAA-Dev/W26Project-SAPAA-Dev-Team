-- F023 (#521): proof of concept project only. Requires the organization sites, certification,
-- work party and Super-User migrations. A maintainer reviews and applies this file by hand.

create or replace function public.remove_unlinked_organization(p_id bigint, p_actor uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.login_is_approved_admin(p_actor) or not public.actor_is_super_user(p_actor) then
    raise exception 'Only a Super-User can change an organization.' using errcode = 'PT403';
  end if;

  -- Lock the parent before checking links. A new foreign key reference must wait for this lock.
  perform 1 from public.organizations where id = p_id for update;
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
end;
$$;

revoke execute on function public.remove_unlinked_organization(bigint, uuid) from public, anon, authenticated;
grant execute on function public.remove_unlinked_organization(bigint, uuid) to service_role;

notify pgrst, 'reload schema';
