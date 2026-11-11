-- US 1.0.7 (Frank's F016): one person record per volunteer. See docs/person-management.md.
--
-- The person (public.people) is the identity. It has a permanent member number. A login
-- (auth.users: one email) is an attribute: public.person_logins links each login to one person,
-- and a person can have several. Reports, tracks, uploads and hours stay keyed by the login, so
-- they follow the person through person_logins with no row moving.
--
-- An admin can merge two people, undo a merge, detach a login into a new person, and assign old
-- reports that carry a typed email (Q11) but no account. Each of these writes one row to
-- person_identity_log with what moved, who did it, when and why. Nothing is deleted: a merged
-- person stays as a row that points at the person it was merged into.
--
-- A human runs this file in the Supabase dashboard after 20261106030000. Every step is safe to
-- run twice. Green reviews it before it is applied.

-- ---- People ----

-- The member number is derived from the id, which never changes, so it never changes either.
alter table public.people
  add column if not exists member_no text generated always as ('SAPAA-' || lpad(id::text, 6, '0')) stored;
alter table public.people
  add column if not exists merged_into bigint references public.people (id) on delete restrict;
alter table public.people add column if not exists merged_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'people_not_merged_into_self') then
    alter table public.people add constraint people_not_merged_into_self check (merged_into is null or merged_into <> id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'people_merged_fields_together') then
    alter table public.people add constraint people_merged_fields_together check ((merged_into is null) = (merged_at is null));
  end if;
end;
$$;

create unique index if not exists people_member_no_key on public.people (member_no);
create index if not exists people_merged_into_idx on public.people (merged_into) where merged_into is not null;

-- ---- Logins ----

-- Deleting a login removes only its link. The person and its history stay.
create table if not exists public.person_logins (
  auth_user_id uuid primary key references auth.users (id) on delete cascade,
  person_id bigint not null references public.people (id) on delete restrict,
  linked_at timestamptz not null default now(),
  linked_by uuid references auth.users (id) on delete set null
);

create index if not exists person_logins_person_id_idx on public.person_logins (person_id);

insert into public.person_logins (auth_user_id, person_id)
select auth_user_id, id from public.people where auth_user_id is not null
on conflict (auth_user_id) do nothing;

alter table public.person_logins enable row level security;
revoke all on public.person_logins from anon, authenticated;

-- The person of the signed-in login. Used by the policies below and by the app.
create or replace function public.current_person_id() returns bigint
  language sql stable security definer set search_path = '' as $$
  select person_id from public.person_logins where auth_user_id = (select auth.uid());
$$;

revoke execute on function public.current_person_id() from public, anon;
grant execute on function public.current_person_id() to authenticated;

-- A user reads the logins of their own person (to list "signed in with" emails); admins use the service role.
grant select on public.person_logins to authenticated;
drop policy if exists "users read the logins of their own person" on public.person_logins;
create policy "users read the logins of their own person"
  on public.person_logins for select to authenticated
  using (person_id = (select public.current_person_id()));

-- Any login of a person can read and edit that person's profile, not only the first one.
drop policy if exists "people are visible to approved users and the owner" on public.people;
create policy "people are visible to approved users and the owner"
  on public.people for select to authenticated
  using (
    (auth.jwt() -> 'app_metadata' ->> 'authenticated') = 'true'
    or id = (select public.current_person_id())
  );

drop policy if exists "users update only their own person record" on public.people;
create policy "users update only their own person record"
  on public.people for update to authenticated
  using (id = (select public.current_person_id()) and merged_into is null)
  with check (id = (select public.current_person_id()) and merged_into is null);

drop policy if exists "socials are visible to approved users and the owner" on public.socials;
create policy "socials are visible to approved users and the owner"
  on public.socials for select to authenticated
  using (
    (auth.jwt() -> 'app_metadata' ->> 'authenticated') = 'true'
    or person_id = (select public.current_person_id())
  );

drop policy if exists "users add only their own socials" on public.socials;
create policy "users add only their own socials"
  on public.socials for insert to authenticated
  with check (person_id = (select public.current_person_id()));

drop policy if exists "users update only their own socials" on public.socials;
create policy "users update only their own socials"
  on public.socials for update to authenticated
  using (person_id = (select public.current_person_id()))
  with check (person_id = (select public.current_person_id()));

-- A new sign-up gets a person and its first login link.
create or replace function public.create_person_for_new_user() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  new_person_id bigint;
begin
  -- left(..., 29) keeps long names inside the display_name check. If the check failed here,
  -- the sign-up itself would fail.
  insert into public.people (auth_user_id, display_name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
                  nullif(split_part(new.email, '@', 1), ''), 'New user'), 29)
  )
  on conflict (auth_user_id) do nothing
  returning id into new_person_id;
  if new_person_id is not null then
    insert into public.person_logins (auth_user_id, person_id) values (new.id, new_person_id)
    on conflict (auth_user_id) do nothing;
  end if;
  return new;
end;
$$;

revoke execute on function public.create_person_for_new_user() from public, anon, authenticated;

-- ---- Identity log ----

create table if not exists public.person_identity_log (
  id bigint generated by default as identity primary key,
  action text not null check (action in ('merge', 'undo', 'detach_login', 'assign_reports')),
  -- merge: the person kept. detach_login: the person the login left. assign_reports: the person given the reports.
  person_id bigint not null references public.people (id) on delete restrict,
  -- merge: the person merged away. detach_login: the new person. undo: the person restored.
  other_person_id bigint references public.people (id) on delete restrict,
  -- undo: the log row it reverses.
  undoes bigint references public.person_identity_log (id) on delete restrict,
  -- What moved, so an undo can move exactly those rows back.
  moved jsonb not null default '{}'::jsonb,
  reason text check (reason is null or length(reason) <= 500),
  actor uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  undone_at timestamptz,
  undone_by uuid references auth.users (id) on delete set null
);

create index if not exists person_identity_log_person_idx on public.person_identity_log (person_id);
create index if not exists person_identity_log_other_idx on public.person_identity_log (other_person_id);

-- Only the server, with the service role, reads or writes the log.
alter table public.person_identity_log enable row level security;
revoke all on public.person_identity_log from anon, authenticated;

-- ---- Merge ----

-- Moves everything of p_loser to p_survivor in one transaction and records it. p_loser stays as
-- a row with merged_into set. Raises 22023 (invalid input) for a refused request.
create or replace function public.merge_people(p_survivor bigint, p_loser bigint, p_reason text, p_actor uuid)
  returns bigint language plpgsql security definer set search_path = '' as $$
declare
  survivor public.people;
  loser public.people;
  moved_logins uuid[];
  moved_sites bigint[];
  socials_moved boolean := false;
  added_skills text[];
  added_focus text[];
  primary_moved boolean := false;
  log_id bigint;
begin
  if p_survivor is null or p_loser is null or p_survivor = p_loser then
    raise exception 'Choose two different people.' using errcode = '22023';
  end if;
  if p_reason is null or length(trim(p_reason)) = 0 or length(p_reason) > 500 then
    raise exception 'Give a reason of at most 500 characters.' using errcode = '22023';
  end if;
  -- Lock both rows in id order, so two merges of the same pair cannot deadlock.
  perform 1 from public.people where id in (p_survivor, p_loser) order by id for update;
  select * into survivor from public.people where id = p_survivor;
  select * into loser from public.people where id = p_loser;
  if survivor.id is null or loser.id is null then
    raise exception 'Person not found.' using errcode = '22023';
  end if;
  if survivor.merged_into is not null or loser.merged_into is not null then
    raise exception 'A person who was already merged cannot be merged again.' using errcode = '22023';
  end if;

  with m as (
    update public.person_logins set person_id = p_survivor, linked_at = now(), linked_by = p_actor
    where person_id = p_loser returning auth_user_id
  ) select coalesce(array_agg(auth_user_id order by auth_user_id), '{}') into moved_logins from m;

  -- The unique auth_user_id moves only when the survivor has none.
  update public.people set auth_user_id = null where id = p_loser;
  if survivor.auth_user_id is null and loser.auth_user_id is not null then
    update public.people set auth_user_id = loser.auth_user_id where id = p_survivor;
    primary_moved := true;
  end if;

  with m as (
    update public.site_stewards set steward_id = p_survivor where steward_id = p_loser returning site_id
  ) select coalesce(array_agg(site_id order by site_id), '{}') into moved_sites from m;

  if exists (select 1 from public.socials where person_id = p_loser)
     and not exists (select 1 from public.socials where person_id = p_survivor) then
    update public.socials set person_id = p_survivor where person_id = p_loser;
    socials_moved := true;
  end if;

  -- Keep the loser's order; skip what the survivor already has.
  added_skills := array(select x from unnest(loser.skills) with ordinality u(x, n) where x <> all(survivor.skills) order by n);
  added_focus := array(select x from unnest(loser.focus_areas) with ordinality u(x, n) where x <> all(survivor.focus_areas) order by n);
  update public.people
     set skills = survivor.skills || added_skills,
         focus_areas = survivor.focus_areas || added_focus,
         activity_points = survivor.activity_points + loser.activity_points
   where id = p_survivor;
  update public.people set activity_points = 0, merged_into = p_survivor, merged_at = now() where id = p_loser;

  insert into public.person_identity_log (action, person_id, other_person_id, moved, reason, actor)
  values ('merge', p_survivor, p_loser, jsonb_build_object(
    'logins', to_jsonb(moved_logins),
    'primary_login', loser.auth_user_id,
    'primary_moved', primary_moved,
    'site_ids', to_jsonb(moved_sites),
    'socials_moved', socials_moved,
    'skills_added', to_jsonb(added_skills),
    'focus_areas_added', to_jsonb(added_focus),
    'activity_points', loser.activity_points
  ), trim(p_reason), p_actor)
  returning id into log_id;
  return log_id;
end;
$$;

-- ---- Detach a login (split one person into two) ----

create or replace function public.detach_login(p_auth_user_id uuid, p_display_name text, p_reason text, p_actor uuid)
  returns bigint language plpgsql security definer set search_path = '' as $$
declare
  login public.person_logins;
  person public.people;
  new_person_id bigint;
  next_primary uuid;
  log_id bigint;
begin
  if p_display_name is null or length(trim(p_display_name)) = 0 or length(trim(p_display_name)) >= 30 then
    raise exception 'Give the new person a name of 1 to 29 characters.' using errcode = '22023';
  end if;
  if p_reason is null or length(trim(p_reason)) = 0 or length(p_reason) > 500 then
    raise exception 'Give a reason of at most 500 characters.' using errcode = '22023';
  end if;
  select * into login from public.person_logins where auth_user_id = p_auth_user_id for update;
  if login.auth_user_id is null then
    raise exception 'Login not found.' using errcode = '22023';
  end if;
  select * into person from public.people where id = login.person_id for update;
  if (select count(*) from public.person_logins where person_id = person.id) < 2 then
    raise exception 'This person has only one login. There is nothing to detach.' using errcode = '22023';
  end if;

  if person.auth_user_id = p_auth_user_id then
    select auth_user_id into next_primary from public.person_logins
     where person_id = person.id and auth_user_id <> p_auth_user_id order by linked_at, auth_user_id limit 1;
    update public.people set auth_user_id = next_primary where id = person.id;
  end if;

  insert into public.people (auth_user_id, display_name) values (p_auth_user_id, trim(p_display_name))
  returning id into new_person_id;
  update public.person_logins set person_id = new_person_id, linked_at = now(), linked_by = p_actor
   where auth_user_id = p_auth_user_id;

  insert into public.person_identity_log (action, person_id, other_person_id, moved, reason, actor)
  values ('detach_login', person.id, new_person_id,
          jsonb_build_object('logins', jsonb_build_array(p_auth_user_id), 'primary_login', next_primary),
          trim(p_reason), p_actor)
  returning id into log_id;
  return log_id;
end;
$$;

-- ---- Assign old reports by their typed email (Q11) ----

-- Reports with no account (user_id is null) whose email answer (question key Q11...) matches
-- p_email, case and spaces ignored, are given to the person's main login.
create or replace function public.assign_reports_by_email(p_person bigint, p_email text, p_reason text, p_actor uuid)
  returns bigint language plpgsql security definer set search_path = '' as $$
declare
  person public.people;
  login uuid;
  report_ids bigint[];
  log_id bigint;
begin
  if p_email is null or position('@' in p_email) = 0 or length(p_email) > 320 then
    raise exception 'Give the email address typed on the reports.' using errcode = '22023';
  end if;
  if p_reason is null or length(trim(p_reason)) = 0 or length(p_reason) > 500 then
    raise exception 'Give a reason of at most 500 characters.' using errcode = '22023';
  end if;
  select * into person from public.people where id = p_person for update;
  if person.id is null or person.merged_into is not null then
    raise exception 'Person not found.' using errcode = '22023';
  end if;
  -- The main login, or the oldest login if the main one was deleted.
  login := coalesce(person.auth_user_id,
    (select auth_user_id from public.person_logins where person_id = person.id order by linked_at, auth_user_id limit 1));
  if login is null then
    raise exception 'This person has no login yet, so the reports cannot be given to them.' using errcode = '22023';
  end if;

  with m as (
    update public.form_responses r set user_id = login
     where r.user_id is null
       and exists (
         select 1 from public.answers a join public.questions q on q.id = a.question_id
          where a.response_id = r.id and q."question key" like 'Q11%'
            and lower(trim(a.obs_value)) = lower(trim(p_email)))
    returning r.id
  ) select coalesce(array_agg(id order by id), '{}') into report_ids from m;

  if cardinality(report_ids) = 0 then
    raise exception 'No report without an account has that email.' using errcode = '22023';
  end if;

  insert into public.person_identity_log (action, person_id, moved, reason, actor)
  values ('assign_reports', p_person,
          jsonb_build_object('report_ids', to_jsonb(report_ids), 'login', login, 'email', lower(trim(p_email))),
          trim(p_reason), p_actor)
  returning id into log_id;
  return log_id;
end;
$$;

-- How many reports assign_reports_by_email would move, without moving them.
create or replace function public.count_reports_by_email(p_email text)
  returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.form_responses r
   where r.user_id is null
     and exists (
       select 1 from public.answers a join public.questions q on q.id = a.question_id
        where a.response_id = r.id and q."question key" like 'Q11%'
          and lower(trim(a.obs_value)) = lower(trim(p_email)));
$$;

-- ---- Undo ----

-- Reverses one merge, detach_login or assign_reports. Only rows still where that action put them
-- move back; anything changed since then stays. The most recent action on a person must be undone first.
create or replace function public.undo_identity_action(p_log_id bigint, p_reason text, p_actor uuid)
  returns bigint language plpgsql security definer set search_path = '' as $$
declare
  entry public.person_identity_log;
  survivor public.people;
  loser public.people;
  log_id bigint;
begin
  if p_reason is null or length(trim(p_reason)) = 0 or length(p_reason) > 500 then
    raise exception 'Give a reason of at most 500 characters.' using errcode = '22023';
  end if;
  select * into entry from public.person_identity_log where id = p_log_id for update;
  if entry.id is null or entry.action = 'undo' then
    raise exception 'Nothing to undo.' using errcode = '22023';
  end if;
  if entry.undone_at is not null then
    raise exception 'This was already undone.' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.person_identity_log later
     where later.id > entry.id and later.action <> 'undo' and later.undone_at is null
       and (later.person_id in (entry.person_id, entry.other_person_id)
            or later.other_person_id in (entry.person_id, entry.other_person_id))
  ) then
    raise exception 'A later change to these people must be undone first.' using errcode = '22023';
  end if;

  perform 1 from public.people where id in (entry.person_id, entry.other_person_id) order by id for update;

  if entry.action = 'merge' then
    select * into survivor from public.people where id = entry.person_id;
    select * into loser from public.people where id = entry.other_person_id;
    update public.person_logins set person_id = loser.id, linked_at = now(), linked_by = p_actor
     where person_id = survivor.id
       and auth_user_id in (select jsonb_array_elements_text(entry.moved -> 'logins')::uuid);
    if (entry.moved ->> 'primary_moved')::boolean then
      update public.people set auth_user_id = null
       where id = survivor.id and auth_user_id = (entry.moved ->> 'primary_login')::uuid;
    end if;
    update public.people
       set auth_user_id = case
             when exists (select 1 from public.person_logins
                           where auth_user_id = (entry.moved ->> 'primary_login')::uuid and person_id = loser.id)
             then (entry.moved ->> 'primary_login')::uuid end,
           merged_into = null, merged_at = null,
           activity_points = (entry.moved ->> 'activity_points')::integer
     where id = loser.id;
    update public.site_stewards set steward_id = loser.id
     where steward_id = survivor.id
       and site_id in (select jsonb_array_elements_text(entry.moved -> 'site_ids')::bigint);
    if (entry.moved ->> 'socials_moved')::boolean then
      update public.socials set person_id = loser.id where person_id = survivor.id
        and not exists (select 1 from public.socials where person_id = loser.id);
    end if;
    update public.people
       set skills = array(select x from unnest(skills) with ordinality u(x, n)
                          where x <> all(array(select jsonb_array_elements_text(entry.moved -> 'skills_added'))) order by n),
           focus_areas = array(select x from unnest(focus_areas) with ordinality u(x, n)
                          where x <> all(array(select jsonb_array_elements_text(entry.moved -> 'focus_areas_added'))) order by n),
           activity_points = greatest(0, activity_points - (entry.moved ->> 'activity_points')::integer)
     where id = survivor.id;

  elsif entry.action = 'detach_login' then
    -- The new person must be as the detach left it: only that login, no site, no contact row.
    if exists (select 1 from public.person_logins
                where person_id = entry.other_person_id
                  and auth_user_id not in (select jsonb_array_elements_text(entry.moved -> 'logins')::uuid))
       or exists (select 1 from public.site_stewards where steward_id = entry.other_person_id)
       or exists (select 1 from public.socials where person_id = entry.other_person_id)
       or exists (select 1 from public.people where id = entry.other_person_id
                   and (activity_points > 0 or skills <> '{}' or focus_areas <> '{}')) then
      raise exception 'The new person has changed since. Merge the two people instead.' using errcode = '22023';
    end if;
    update public.person_logins set person_id = entry.person_id, linked_at = now(), linked_by = p_actor
     where person_id = entry.other_person_id
       and auth_user_id in (select jsonb_array_elements_text(entry.moved -> 'logins')::uuid);
    update public.people set auth_user_id = null where id = entry.other_person_id;
    update public.people set auth_user_id = (entry.moved -> 'logins' ->> 0)::uuid
     where id = entry.person_id and auth_user_id is null;
    -- The new person is closed by pointing it back at the person it came from.
    update public.people set merged_into = entry.person_id, merged_at = now() where id = entry.other_person_id;

  elsif entry.action = 'assign_reports' then
    update public.form_responses set user_id = null
     where user_id = (entry.moved ->> 'login')::uuid
       and id in (select jsonb_array_elements_text(entry.moved -> 'report_ids')::bigint);
  end if;

  update public.person_identity_log set undone_at = now(), undone_by = p_actor where id = entry.id;
  insert into public.person_identity_log (action, person_id, other_person_id, undoes, moved, reason, actor)
  values ('undo', entry.person_id, entry.other_person_id, entry.id, '{}'::jsonb, trim(p_reason), p_actor)
  returning id into log_id;
  return log_id;
end;
$$;

-- Only the server calls these, with the service role, after it has checked that the caller is an approved admin.
revoke execute on function public.merge_people(bigint, bigint, text, uuid) from public, anon, authenticated;
revoke execute on function public.detach_login(uuid, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.assign_reports_by_email(bigint, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.count_reports_by_email(text) from public, anon, authenticated;
revoke execute on function public.undo_identity_action(bigint, text, uuid) from public, anon, authenticated;
grant execute on function public.merge_people(bigint, bigint, text, uuid) to service_role;
grant execute on function public.detach_login(uuid, text, text, uuid) to service_role;
grant execute on function public.assign_reports_by_email(bigint, text, text, uuid) to service_role;
grant execute on function public.count_reports_by_email(text) to service_role;
grant execute on function public.undo_identity_action(bigint, text, uuid) to service_role;
grant select, insert, update on public.person_logins, public.person_identity_log to service_role;

notify pgrst, 'reload schema';
