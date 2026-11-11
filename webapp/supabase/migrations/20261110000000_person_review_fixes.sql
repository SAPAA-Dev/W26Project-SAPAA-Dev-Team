-- US 1.0.7: fixes from the review of PR #443. Run after 20261109000000_person_frank_answers.sql.
-- Every step is safe to run twice.
--
-- R-F1  Signed-in users read only the public columns of people. Address, emergency contact and the
--       other private columns are read by the server (service role) or through member_roster().
-- R-F4  replace_person_contacts and set_person_membership: one transaction for each save.
-- R-F7  Removing a membership, or giving a level to a person who had none, clears the approval.
-- R-F10 membership_dashboard().totalActive counts only the open states (as the Active filter does).
-- R-F11 member_roster() already orders by lower(display_name), id (20261109000000), so the server can page it.

-- ---- R-F1: column grants on people ----

-- Revoking the table SELECT also revokes the column SELECTs, so the grant below is the whole list.
-- These are the columns that code with a signed-in session reads: the steward search and site steward
-- (id, display_name, merged_into), report submitters (id, display_name), PATCH /api/profile (id,
-- auth_user_id, display_name, skills, focus_areas) and the original user model columns.
revoke select on public.people from anon, authenticated;
grant select (id, auth_user_id, display_name, skills, focus_areas, activity_points, created_at, updated_at,
              member_no, merged_into)
  on public.people to authenticated;

-- ---- R-F4: contact lists in one transaction ----

-- Replaces the emails and/or phones of a person. A null list is left as it is. If an insert fails
-- (for example a duplicate email), the whole call fails and the old lists stay.
create or replace function public.replace_person_contacts(p_person bigint, p_emails jsonb, p_phones jsonb)
  returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.people where id = p_person for update;
  if not found then
    raise exception 'Person not found.' using errcode = 'P0002';
  end if;
  if p_emails is not null then
    delete from public.person_emails where person_id = p_person;
    insert into public.person_emails (person_id, email, label, is_primary)
    select p_person, e.item ->> 'email', e.item ->> 'label', coalesce((e.item ->> 'is_primary')::boolean, false)
      from jsonb_array_elements(p_emails) with ordinality as e(item, n)
     order by e.n;
  end if;
  if p_phones is not null then
    delete from public.person_phones where person_id = p_person;
    insert into public.person_phones (person_id, number, kind, is_primary)
    select p_person, h.item ->> 'number', coalesce(h.item ->> 'kind', 'other'), coalesce((h.item ->> 'is_primary')::boolean, false)
      from jsonb_array_elements(p_phones) with ordinality as h(item, n)
     order by h.n;
  end if;
end;
$$;

-- Sets the level, expiry and waiver of a person and writes the 'membership' History line in one
-- transaction. Waived keeps no date. The History line has the same shape as logMembership in
-- lib/personServer.ts: moved = {old: {type, next_pay_due, waived}, new: {...}}, and it is written only
-- when something changed.
create or replace function public.set_person_membership(
  p_person bigint, p_type text, p_next_pay_due date, p_waived boolean, p_reason text, p_actor uuid)
  returns void language plpgsql security definer set search_path = '' as $$
declare
  prior public.people;
  waived boolean := coalesce(p_waived, false);
  due date := case when coalesce(p_waived, false) then null else p_next_pay_due end;
begin
  select * into prior from public.people where id = p_person for update;
  if not found then
    raise exception 'Person not found.' using errcode = 'P0002';
  end if;
  if prior.merged_into is not null then
    raise exception 'This person was merged into another one and cannot be changed.' using errcode = '22023';
  end if;
  update public.people set membership_type = p_type, next_pay_due = due, next_pay_waived = waived
   where id = p_person;
  if prior.membership_type is distinct from p_type or prior.next_pay_due is distinct from due
     or prior.next_pay_waived is distinct from waived then
    insert into public.person_identity_log (action, person_id, moved, reason, actor)
    values ('membership', p_person,
            jsonb_build_object(
              'old', jsonb_build_object('type', prior.membership_type, 'next_pay_due', prior.next_pay_due,
                                        'waived', prior.next_pay_waived),
              'new', jsonb_build_object('type', p_type, 'next_pay_due', due, 'waived', waived)),
            p_reason, p_actor);
  end if;
end;
$$;

-- ---- R-F7: a new membership needs its own approval ----

-- Same as 20261108000200, plus: when the level goes to none, or from none to a level, the approval is
-- cleared, so the new membership is Pending again. A change between two levels keeps the approval. An
-- update that sets the approval itself (a merge or an undo copying the whole membership) is kept as given.
create or replace function public.people_level_changed() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if pg_trigger_depth() > 1 or new.membership_type is not distinct from old.membership_type then
    return new;
  end if;
  new.level_changed_at := now();
  if old.membership_type is null and new.membership_type is not null and new.member_since is null then
    new.member_since := (now() at time zone 'America/Edmonton')::date;
  end if;
  if (old.membership_type is null) <> (new.membership_type is null)
     and new.membership_approved_at is not distinct from old.membership_approved_at then
    new.membership_approved_at := null;
    new.membership_approved_by := null;
  end if;
  return new;
end;
$$;

-- ---- R-F10: the Active total uses the same states as the Active filter ----

-- Same as 20261109000000, except totalActive: current, due_soon, overdue, lifetime and waived
-- (OPEN_STATES in app/v2/_components/admin/people/common.tsx). Pending, lapsed and none are not active.
create or replace function public.membership_dashboard()
  returns jsonb language sql stable security definer set search_path = '' as $$
  with t as (select (now() at time zone 'America/Edmonton')::date as today),
  s as (
    select p.id, p.member_no, p.display_name, p.membership_type, p.next_pay_due, p.created_at,
           p.member_since, p.level_changed_at, p.membership_approved_at,
           exists (select 1 from public.person_terms_acceptances a
                    where a.person_id = p.id and a.year = extract(year from t.today)) as terms_ok,
           case
             when l.code is null then 'none'
             when l.requires_approval and p.membership_approved_at is null then 'pending'
             when l.renewal_mode = 'never' then 'lifetime'
             when p.next_pay_waived then 'waived'
             when p.next_pay_due is null or p.next_pay_due > t.today + 30 then 'current'
             when p.next_pay_due >= t.today then 'due_soon'
             when t.today - p.next_pay_due <= l.grace_days then 'overdue'
             else 'lapsed'
           end as state
      from public.people p
      cross join t
      left join public.membership_levels l on l.code = p.membership_type
     where p.merged_into is null
  )
  select jsonb_build_object(
    'totalActive', (select count(*) from s where state in ('current', 'due_soon', 'overdue', 'lifetime', 'waived')),
    'byLevel', coalesce((select jsonb_agg(jsonb_build_object('code', l.code, 'name', l.name, 'colour', l.colour,
                                'count', (select count(*) from s where s.membership_type = l.code))
                                order by l.sort_order, l.code) from public.membership_levels l), '[]'::jsonb),
    'byState', jsonb_build_object(
      'pending', (select count(*) from s where state = 'pending'),
      'current', (select count(*) from s where state = 'current'),
      'due_soon', (select count(*) from s where state = 'due_soon'),
      'overdue', (select count(*) from s where state = 'overdue'),
      'lapsed', (select count(*) from s where state = 'lapsed'),
      'waived', (select count(*) from s where state = 'waived'),
      'lifetime', (select count(*) from s where state = 'lifetime'),
      'none', (select count(*) from s where state = 'none')),
    'newThisMonth', (select count(*) from s, t where date_trunc('month', s.created_at at time zone 'America/Edmonton')
                       = date_trunc('month', t.today::timestamp)),
    'newThisYear', (select count(*) from s, t where extract(year from s.created_at at time zone 'America/Edmonton')
                      = extract(year from t.today)),
    'dueSoon', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'memberNo', member_no, 'displayName', display_name,
                                  'nextPayDue', next_pay_due, 'memberSince', member_since,
                                  'levelChangedAt', level_changed_at) order by next_pay_due, id)
                           from s where state = 'due_soon'), '[]'::jsonb),
    'lapsed', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'memberNo', member_no, 'displayName', display_name,
                                  'nextPayDue', next_pay_due, 'memberSince', member_since,
                                  'levelChangedAt', level_changed_at) order by next_pay_due, id)
                          from s where state = 'lapsed'), '[]'::jsonb),
    'pendingList', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'memberNo', member_no, 'displayName', display_name,
                                  'nextPayDue', next_pay_due, 'memberSince', member_since,
                                  'levelChangedAt', level_changed_at, 'approvedAt', membership_approved_at,
                                  'termsAccepted', terms_ok) order by lower(display_name), id)
                              from s where state = 'pending'), '[]'::jsonb),
    'termsNotAcceptedThisYear', (select count(*) from s, t where s.membership_type is not null
                                   and not exists (select 1 from public.person_terms_acceptances a
                                                    where a.person_id = s.id and a.year = extract(year from t.today))),
    'noLogin', (select count(*) from s where not exists (select 1 from public.person_logins pl where pl.person_id = s.id)),
    'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name,
                                'count', (select count(*) from public.person_group_members m
                                           join public.people pm on pm.id = m.person_id and pm.merged_into is null
                                          where m.group_id = g.id)) order by g.name, g.id)
                          from public.person_groups g where not g.archived), '[]'::jsonb)
  );
$$;

-- ---- Who may call what ----

revoke execute on function public.replace_person_contacts(bigint, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.set_person_membership(bigint, text, date, boolean, text, uuid) from public, anon, authenticated;
revoke execute on function public.membership_dashboard() from public, anon, authenticated;
grant execute on function public.replace_person_contacts(bigint, jsonb, jsonb) to service_role;
grant execute on function public.set_person_membership(bigint, text, date, boolean, text, uuid) to service_role;
grant execute on function public.membership_dashboard() to service_role;

notify pgrst, 'reload schema';
