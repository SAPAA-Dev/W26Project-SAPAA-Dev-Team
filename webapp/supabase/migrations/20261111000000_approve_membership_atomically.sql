-- US 1.0.7 AT40 (review of #468): approving a membership and writing its History entry happen in one
-- transaction. Before this, the app updated people and then inserted the log row; a failed insert left
-- the membership approved with no History entry, and a retry was refused as "already approved".
-- Safe to run twice. Service role only.

create or replace function public.approve_person_membership(p_person bigint, p_reason text, p_actor uuid)
  returns void language plpgsql security definer set search_path = '' as $$
declare
  prior public.people;
  vals jsonb;
begin
  select * into prior from public.people where id = p_person for update;
  if not found then
    raise exception 'Person not found.' using errcode = 'P0002';
  end if;
  if prior.merged_into is not null then
    raise exception 'This person was merged into another one and cannot be changed.' using errcode = '22023';
  end if;
  if prior.membership_type is null then
    raise exception 'Choose a membership level before approving.' using errcode = '22023';
  end if;
  -- Recheck under the lock: another admin may have moved the person to a level that needs no approval.
  if not exists (
    select 1 from public.membership_levels
     where code = prior.membership_type and requires_approval
  ) then
    raise exception 'This level does not need approval.' using errcode = '22023';
  end if;
  if prior.membership_approved_at is not null then
    raise exception 'This membership is already approved.' using errcode = '22023';
  end if;
  -- The same rule as approveMembership: this year's terms (America/Edmonton) must be recorded first.
  if not exists (
    select 1 from public.person_terms_acceptances
     where person_id = p_person
       and year = extract(year from (now() at time zone 'America/Edmonton'))::integer
  ) then
    raise exception 'Record this year''s terms before approving.' using errcode = '22023';
  end if;
  update public.people set membership_approved_at = now(), membership_approved_by = p_actor where id = p_person;
  -- Same shape as logMembership in lib/personServer.ts for an approval.
  vals := jsonb_build_object('type', prior.membership_type, 'next_pay_due', prior.next_pay_due,
                             'waived', coalesce(prior.next_pay_waived, false));
  insert into public.person_identity_log (action, person_id, moved, reason, actor)
  values ('membership', p_person, jsonb_build_object('old', vals, 'new', vals, 'approved', true), p_reason, p_actor);
end;
$$;

revoke all on function public.approve_person_membership(bigint, text, uuid) from public, anon, authenticated;
grant execute on function public.approve_person_membership(bigint, text, uuid) to service_role;

notify pgrst, 'reload schema';
