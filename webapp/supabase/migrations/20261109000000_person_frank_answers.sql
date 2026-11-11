-- US 1.0.7 (Frank's answers of Nov 9): choose each field in a merge, Super-Users, a hand-edited
-- membership expiry, calendar-year levels, membership approval, Frank's custom fields, and a roster
-- that always shows email and phone. See docs/person-management.md.
-- Run after 20261108000200_membership_admin.sql.
--
-- 1. merge_people takes p_choices: for each field group the admin keeps the survivor's value or takes
--    the loser's. Taken values overwrite the survivor's and are recorded in moved.replaced, so the undo
--    puts them back exactly. The old four-argument merge_people is dropped (PostgREST would see two).
-- 2. Only a Super-User (people.is_super_user, with an approved admin login) can merge two people or
--    undo a merge. set_super_user changes the flag. Who may be the first Super-User is decided there.
-- 3. Every change of a membership expiry or level is written to person_identity_log as 'membership'
--    (by the server). Not undoable.
-- 4/5. membership_levels.renewal_mode, and people.membership_approved_at/by for the Pending state
--    (requires_approval and not approved yet).
-- 6. person_field_definitions.allow_other and the four fields Frank asked for.
-- 7. member_roster shows emails and phones of every listed person. people.share_contact stays in the
--    table but nothing reads it any more.
--
-- A human runs this file in the Supabase dashboard. Every step is safe to run twice. Green reviews it.
-- Do not run 000200 again after this file without running this file again: 000200 restores the older
-- merge_people, undo_identity_action, person_untouched, member_roster and membership_dashboard.

-- Remember whether this is the first run, so the one-time backfills below do not undo later edits.
do $$
begin
  perform set_config('f016.fa_approval_first', (not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'people' and column_name = 'membership_approved_at'))::text, false);
  perform set_config('f016.fa_levels_first', (not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'membership_levels' and column_name = 'renewal_mode'))::text, false);
end;
$$;

-- ---- People: Super-User and membership approval ----

alter table public.people
  add column if not exists is_super_user boolean not null default false,
  add column if not exists membership_approved_at timestamptz,
  add column if not exists membership_approved_by uuid references auth.users (id) on delete set null;

create index if not exists people_super_user_idx on public.people (id) where is_super_user;
create index if not exists people_membership_approved_by_idx on public.people (membership_approved_by)
  where membership_approved_by is not null;

-- People who already have a level are approved, so nobody goes Pending on deploy. First run only.
do $$
begin
  if current_setting('f016.fa_approval_first', true) = 'true' then
    update public.people set membership_approved_at = now()
     where membership_type is not null and membership_approved_at is null;
  end if;
end;
$$;

-- ---- Membership levels: calendar year, months or never ----

alter table public.membership_levels
  add column if not exists renewal_mode text not null default 'calendar_year'
    check (renewal_mode in ('calendar_year', 'months', 'never'));

-- First run only. A level made before this file keeps what it did: no months meant never expired.
-- Then Frank's table for the five levels the app started with.
do $$
begin
  if current_setting('f016.fa_levels_first', true) = 'true' then
    update public.membership_levels
       set renewal_mode = case when renewal_months is null then 'never' else 'months' end;
    update public.membership_levels
       set renewal_mode = 'calendar_year', grace_days = 30, requires_approval = true
     where code in ('paid_annual', 'in_kind_annual');
    update public.membership_levels
       set renewal_mode = 'never', renewal_months = null, requires_approval = true
     where code = 'lifetime';
    update public.membership_levels
       set renewal_mode = 'calendar_year', grace_days = 30, requires_approval = true,
           description = 'GoA and Guest level: 365 days, 30 days grace.'
     where code in ('invited_guest', 'goa_staff');
  end if;
end;
$$;

-- ---- Custom fields: "Other" and Frank's four fields ----

alter table public.person_field_definitions add column if not exists allow_other boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'person_field_definitions_allow_other_check') then
    alter table public.person_field_definitions add constraint person_field_definitions_allow_other_check
      check (not allow_other or field_type in ('select', 'multi_select'));
  end if;
end;
$$;

-- By key, so a second run (or a field an admin already made with the key) is left alone.
with base as (select coalesce(max(sort_order), 0) as top from public.person_field_definitions)
insert into public.person_field_definitions
  (key, label, help_text, field_type, options, visibility, member_editable, allow_other, sort_order)
select v.key, v.label, v.help_text, v.field_type, v.options, v.visibility, v.member_editable, v.allow_other, base.top + v.n
  from base, (values
    (1, 'important', 'Important to me', null::text, 'multi_select',
     array['Oil/gas on natural areas', 'Off-highway vehicles', 'Vandalism', 'Overuse/abuse', 'Grazing',
           'How to report to authorities', 'Being a good neighbour to a natural area']::text[],
     'member', true, true),
    (2, 'volunteer_interests', 'Volunteer interests', null::text, 'multi_select',
     array['Executive/Board', 'Newsletter', 'Social media', 'Conference organization', 'Field trips']::text[],
     'member', true, true),
    (3, 'certificates', 'Certificates', 'Admins update these once a year.', 'multi_select',
     array['First aid - basic', 'First aid - intermediate or higher']::text[],
     'member', true, true),
    (4, 'area_org', 'Area or organization', null::text, 'text', null::text[], 'admin', false, false)
  ) as v(n, key, label, help_text, field_type, options, visibility, member_editable, allow_other)
on conflict (key) do nothing;

-- ---- Identity log: two more actions ----

alter table public.person_identity_log drop constraint if exists person_identity_log_action_check;
alter table public.person_identity_log add constraint person_identity_log_action_check
  check (action in ('merge', 'undo', 'detach_login', 'assign_reports', 'create', 'branch', 'membership', 'super_user'));

-- ---- Who is a Super-User ----

-- True for a login that is an approved admin (the same test the server makes: role admin, authenticated).
create or replace function public.login_is_approved_admin(p_user uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u
                  where u.id = p_user
                    and u.raw_app_meta_data ->> 'role' = 'admin'
                    and u.raw_app_meta_data ->> 'authenticated' = 'true');
$$;

-- A Super-User takes effect only when the flag is set, the person is not merged away, and at least one
-- of the person's logins is an approved admin.
create or replace function public.person_super_user_effective(p_person bigint) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.people p
     where p.id = p_person and p.is_super_user and p.merged_into is null
       and exists (select 1 from public.person_logins l
                    where l.person_id = p.id and public.login_is_approved_admin(l.auth_user_id)));
$$;

-- The person of the login p_actor is an effective Super-User. A null or unknown actor is not.
create or replace function public.actor_is_super_user(p_actor uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce((select public.person_super_user_effective(l.person_id)
                     from public.person_logins l where l.auth_user_id = p_actor), false);
$$;

-- Makes a person a Super-User or removes it. The actor must be a Super-User. While no effective
-- Super-User exists, an approved admin may make the first one (bootstrap). Raises 22023.
create or replace function public.set_super_user(p_person bigint, p_on boolean, p_reason text, p_actor uuid)
  returns bigint language plpgsql security definer set search_path = '' as $$
declare
  target public.people;
  bootstrap boolean := false;
  log_id bigint;
begin
  if p_on is null then
    raise exception 'Choose whether the person is a Super-User.' using errcode = '22023';
  end if;
  if p_reason is null or length(trim(p_reason)) = 0 or length(p_reason) > 500 then
    raise exception 'Give a reason of at most 500 characters.' using errcode = '22023';
  end if;
  -- Two admins cannot both bootstrap at once.
  perform pg_advisory_xact_lock(hashtext('sapaa.super_user'));
  if not public.actor_is_super_user(p_actor) then
    if exists (select 1 from public.people p where p.is_super_user and public.person_super_user_effective(p.id)) then
      raise exception 'Only a Super-User can make or remove a Super-User.' using errcode = '22023';
    end if;
    if p_actor is null or not public.login_is_approved_admin(p_actor) then
      raise exception 'Only an administrator can make the first Super-User.' using errcode = '22023';
    end if;
    bootstrap := true;
  end if;
  select * into target from public.people where id = p_person for update;
  if target.id is null or target.merged_into is not null then
    raise exception 'Person not found.' using errcode = '22023';
  end if;
  if target.is_super_user = p_on then
    raise exception using errcode = '22023',
      message = case when p_on then 'This person is already a Super-User.' else 'This person is not a Super-User.' end;
  end if;

  update public.people set is_super_user = p_on where id = p_person;
  insert into public.person_identity_log (action, person_id, moved, reason, actor)
  values ('super_user', p_person, jsonb_build_object('on', p_on, 'was', target.is_super_user, 'bootstrap', bootstrap),
          trim(p_reason), p_actor)
  returning id into log_id;
  return log_id;
end;
$$;

-- ---- Internal helpers: the new columns ----

-- Same as 000200, plus the name, the person type, the waiver and the approval.
create or replace function public.person_apply_fields(p_id bigint, p_patch jsonb)
  returns void language sql security definer set search_path = '' as $$
  update public.people p set
    display_name = r.display_name, person_type = r.person_type,
    first_name = r.first_name, last_name = r.last_name, other_names = r.other_names, nickname = r.nickname,
    pronouns = r.pronouns, preferred_login = r.preferred_login,
    address_street = r.address_street, address_city = r.address_city, address_province = r.address_province,
    address_postal_code = r.address_postal_code, address_country = r.address_country,
    nearest_leap_year = r.nearest_leap_year, biography = r.biography, photo_path = r.photo_path,
    emergency_name = r.emergency_name, emergency_relationship = r.emergency_relationship,
    emergency_phone = r.emergency_phone, emergency_notes = r.emergency_notes,
    membership_type = r.membership_type, next_pay_due = r.next_pay_due, next_pay_waived = r.next_pay_waived,
    member_since = r.member_since,
    membership_approved_at = r.membership_approved_at, membership_approved_by = r.membership_approved_by
  from public.people b, lateral jsonb_populate_record(b, p_patch) r
  where b.id = p_id and p.id = p_id;
$$;

-- Same as 000200, plus Super-User and approval: a person given either is no longer as a detach left it.
create or replace function public.person_untouched(p_id bigint, p_logins uuid[])
  returns boolean language sql stable security definer set search_path = '' as $$
  select not (
    exists (select 1 from public.person_logins where person_id = p_id and auth_user_id <> all(p_logins))
    or exists (select 1 from public.site_stewards where steward_id = p_id)
    or exists (select 1 from public.socials where person_id = p_id)
    or exists (select 1 from public.person_emails where person_id = p_id)
    or exists (select 1 from public.person_phones where person_id = p_id)
    or exists (select 1 from public.person_terms_acceptances where person_id = p_id)
    or exists (select 1 from public.person_report_credits where person_id = p_id)
    or exists (select 1 from public.person_field_values where person_id = p_id)
    or exists (select 1 from public.person_group_members where person_id = p_id)
    or exists (select 1 from public.person_notes where person_id = p_id)
    or exists (
      select 1 from public.people p
       where p.id = p_id
         and (p.activity_points > 0 or p.skills <> '{}' or p.focus_areas <> '{}' or p.share_contact or p.next_pay_waived
              or p.is_super_user or p.membership_approved_at is not null
              or not (row(p.first_name, p.last_name, p.other_names, p.nickname, p.pronouns, p.preferred_login,
                          p.address_street, p.address_city, p.address_province, p.address_postal_code, p.address_country,
                          p.nearest_leap_year, p.biography, p.photo_path, p.emergency_name, p.emergency_relationship,
                          p.emergency_phone, p.emergency_notes, p.membership_type, p.next_pay_due) is null)))
  );
$$;

-- ---- Merge ----

-- p_choices maps a field group to 'survivor' (the default) or 'loser'. Groups and their columns:
--   name (display_name, first_name, last_name, other_names, nickname), pronouns, preferred_login,
--   contact_email (socials.email), address (all address_*), biography, photo (photo_path),
--   emergency (all emergency_*), membership (membership_type, next_pay_due, next_pay_waived,
--   member_since, membership_approved_at/by), leap_year (nearest_leap_year), person_type.
-- A 'loser' group copies all of the loser's values of that group over the survivor's, unless the
-- loser has nothing in the group (then there is nothing to take). Anything else blank on the survivor
-- is still filled from the loser. moved.replaced is {column: {from, to}} for what a choice changed
-- (from = the survivor's value before, to = the value after, level_changed_at included when the level
-- changed), moved.contact_email is {from, to} or null, moved.choices the choices as given.
-- Only a Super-User (see actor_is_super_user) can merge. A null actor is refused too.
drop function if exists public.merge_people(bigint, bigint, text, uuid);
create or replace function public.merge_people(
  p_survivor bigint, p_loser bigint, p_reason text, p_actor uuid, p_choices jsonb default '{}'::jsonb)
  returns bigint language plpgsql security definer set search_path = '' as $$
declare
  survivor public.people;
  survivor_after public.people;
  loser public.people;
  choices jsonb := coalesce(p_choices, '{}'::jsonb);
  loser_groups text[];
  replace_patch jsonb;
  replaced jsonb := '{}'::jsonb;
  contact_from text;
  contact_to text;
  contact_email jsonb;
  moved_logins uuid[];
  moved_sites bigint[];
  socials_moved boolean := false;
  added_skills text[];
  added_focus text[];
  primary_moved boolean := false;
  email_ids bigint[];
  email_demoted bigint[];
  email_promoted bigint;
  phone_ids bigint[];
  phone_demoted bigint[];
  phone_promoted bigint;
  terms_ids bigint[];
  credit_ids bigint[];
  field_ids bigint[];
  group_ids bigint[];
  note_ids bigint[];
  filled jsonb;
  waived_filled boolean;
  filled_since date;
  log_id bigint;
  groups constant jsonb := '{
    "name": ["display_name", "first_name", "last_name", "other_names", "nickname"],
    "pronouns": ["pronouns"],
    "preferred_login": ["preferred_login"],
    "address": ["address_street", "address_city", "address_province", "address_postal_code", "address_country"],
    "biography": ["biography"],
    "photo": ["photo_path"],
    "emergency": ["emergency_name", "emergency_relationship", "emergency_phone", "emergency_notes"],
    "membership": ["membership_type", "next_pay_due", "next_pay_waived", "member_since",
                   "membership_approved_at", "membership_approved_by"],
    "leap_year": ["nearest_leap_year"],
    "person_type": ["person_type"]
  }';
  fillable constant text[] := array['first_name', 'last_name', 'other_names', 'nickname', 'pronouns', 'preferred_login',
    'address_street', 'address_city', 'address_province', 'address_postal_code', 'address_country',
    'nearest_leap_year', 'biography', 'photo_path', 'emergency_name', 'emergency_relationship',
    'emergency_phone', 'emergency_notes', 'membership_type', 'next_pay_due', 'member_since',
    'membership_approved_at', 'membership_approved_by'];
begin
  if not public.actor_is_super_user(p_actor) then
    raise exception 'Only a Super-User can merge people.' using errcode = '22023';
  end if;
  if p_survivor is null or p_loser is null or p_survivor = p_loser then
    raise exception 'Choose two different people.' using errcode = '22023';
  end if;
  if p_reason is null or length(trim(p_reason)) = 0 or length(p_reason) > 500 then
    raise exception 'Give a reason of at most 500 characters.' using errcode = '22023';
  end if;
  if jsonb_typeof(choices) <> 'object'
     or exists (select 1 from jsonb_each(choices) c
                 where c.key <> all (array['name', 'pronouns', 'preferred_login', 'contact_email', 'address', 'biography',
                                           'photo', 'emergency', 'membership', 'leap_year', 'person_type'])
                    or c.value not in ('"survivor"'::jsonb, '"loser"'::jsonb)) then
    raise exception 'Choose survivor or loser for each field group.' using errcode = '22023';
  end if;
  loser_groups := array(select c.key from jsonb_each_text(choices) c where c.value = 'loser' order by c.key);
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

  -- Contact email: both have a contact row, and the admin took the loser's email.
  if not socials_moved and choices ->> 'contact_email' = 'loser' then
    select s.email, l.email into contact_from, contact_to
      from public.socials s join public.socials l on l.person_id = p_loser
     where s.person_id = p_survivor;
    if found and contact_to is not null and contact_to is distinct from contact_from then
      update public.socials set email = contact_to where person_id = p_survivor;
      contact_email := jsonb_build_object('from', contact_from, 'to', contact_to);
    end if;
  end if;

  -- Emails: an exact duplicate (same address, any case) stays on the loser. The survivor keeps its
  -- primary; a moved primary is demoted unless the survivor has none.
  email_ids := array(select e.id from public.person_emails e where e.person_id = p_loser
    and not exists (select 1 from public.person_emails s where s.person_id = p_survivor and lower(s.email) = lower(e.email))
    order by e.id);
  email_demoted := array(select e.id from public.person_emails e where e.id = any(email_ids) and e.is_primary
    and exists (select 1 from public.person_emails s where s.person_id = p_survivor and s.is_primary));
  update public.person_emails set person_id = p_survivor, is_primary = is_primary and id <> all(email_demoted)
   where id = any(email_ids);
  if cardinality(email_ids) > 0 and not exists (select 1 from public.person_emails where person_id = p_survivor and is_primary) then
    email_promoted := (select id from public.person_emails where person_id = p_survivor order by id limit 1);
    update public.person_emails set is_primary = true where id = email_promoted;
  end if;

  phone_ids := array(select e.id from public.person_phones e where e.person_id = p_loser
    and not exists (select 1 from public.person_phones s where s.person_id = p_survivor and trim(s.number) = trim(e.number))
    order by e.id);
  phone_demoted := array(select e.id from public.person_phones e where e.id = any(phone_ids) and e.is_primary
    and exists (select 1 from public.person_phones s where s.person_id = p_survivor and s.is_primary));
  update public.person_phones set person_id = p_survivor, is_primary = is_primary and id <> all(phone_demoted)
   where id = any(phone_ids);
  if cardinality(phone_ids) > 0 and not exists (select 1 from public.person_phones where person_id = p_survivor and is_primary) then
    phone_promoted := (select id from public.person_phones where person_id = p_survivor order by id limit 1);
    update public.person_phones set is_primary = true where id = phone_promoted;
  end if;

  -- Terms: the survivor's row wins for a year both accepted; the loser's row for that year stays.
  terms_ids := array(select t.id from public.person_terms_acceptances t where t.person_id = p_loser
    and not exists (select 1 from public.person_terms_acceptances s where s.person_id = p_survivor and s.year = t.year)
    order by t.id);
  update public.person_terms_acceptances set person_id = p_survivor where id = any(terms_ids);

  credit_ids := array(select id from public.person_report_credits where person_id = p_loser order by id);
  update public.person_report_credits set person_id = p_survivor where id = any(credit_ids);

  -- Custom field values: the survivor keeps its own value for a field both have.
  field_ids := array(select v.field_id from public.person_field_values v where v.person_id = p_loser
    and not exists (select 1 from public.person_field_values s where s.person_id = p_survivor and s.field_id = v.field_id)
    order by v.field_id);
  update public.person_field_values set person_id = p_survivor where person_id = p_loser and field_id = any(field_ids);

  -- Groups: a group both are in keeps the survivor's row (role and date).
  group_ids := array(select g.group_id from public.person_group_members g where g.person_id = p_loser
    and not exists (select 1 from public.person_group_members s where s.person_id = p_survivor and s.group_id = g.group_id)
    order by g.group_id);
  update public.person_group_members set person_id = p_survivor where person_id = p_loser and group_id = any(group_ids);

  note_ids := array(select id from public.person_notes where person_id = p_loser order by id);
  update public.person_notes set person_id = p_survivor where id = any(note_ids);

  -- The admin took the loser's value for these groups. Every column of the group is copied (so an
  -- address stays one address), unless the loser has nothing in the group.
  replace_patch := (select coalesce(jsonb_object_agg(c.col, l.value), '{}'::jsonb)
                      from jsonb_each(groups) g
                      cross join lateral jsonb_array_elements_text(g.value) as c(col)
                      join jsonb_each(to_jsonb(loser)) l on l.key = c.col
                     where g.key = any(loser_groups)
                       and exists (select 1 from jsonb_array_elements_text(g.value) as c2(col)
                                     join jsonb_each(to_jsonb(loser)) l2 on l2.key = c2.col
                                    where l2.value not in ('null'::jsonb, 'false'::jsonb)));
  if replace_patch <> '{}'::jsonb then
    perform public.person_apply_fields(p_survivor, replace_patch);
    -- Record what changed, as it is now: a trigger may have set member_since and level_changed_at.
    select * into survivor_after from public.people where id = p_survivor;
    replaced := (select coalesce(jsonb_object_agg(k.col, jsonb_build_object(
                          'from', to_jsonb(survivor) -> k.col, 'to', to_jsonb(survivor_after) -> k.col)), '{}'::jsonb)
                   from (select jsonb_object_keys(replace_patch) as col
                         union select 'level_changed_at' where replace_patch ? 'membership_type') k
                  where to_jsonb(survivor) -> k.col is distinct from to_jsonb(survivor_after) -> k.col);
  end if;

  -- Blank attributes of the survivor are filled from the loser. What was filled is kept for the undo.
  filled := (select coalesce(jsonb_object_agg(l.key, l.value), '{}'::jsonb)
               from jsonb_each(to_jsonb(loser)) l
               join jsonb_each(to_jsonb(survivor)) s using (key)
              where l.key = any(fillable) and not replace_patch ? l.key
                and s.value = 'null'::jsonb and l.value <> 'null'::jsonb);
  waived_filled := filled ? 'membership_type' and loser.next_pay_waived and not survivor.next_pay_waived;
  perform public.person_apply_fields(p_survivor, filled);
  -- A level filled in above can set member_since by the trigger. Record it too, so the undo blanks it.
  if survivor.member_since is null and not filled ? 'member_since' and not replace_patch ? 'member_since' then
    select p.member_since into filled_since from public.people p where p.id = p_survivor;
    if filled_since is not null then
      filled := filled || jsonb_build_object('member_since', filled_since);
    end if;
  end if;
  if waived_filled then
    update public.people set next_pay_waived = true where id = p_survivor;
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
    'activity_points', loser.activity_points,
    'email_ids', to_jsonb(email_ids),
    'email_demoted_ids', to_jsonb(email_demoted),
    'email_promoted_id', email_promoted,
    'phone_ids', to_jsonb(phone_ids),
    'phone_demoted_ids', to_jsonb(phone_demoted),
    'phone_promoted_id', phone_promoted,
    'terms_ids', to_jsonb(terms_ids),
    'credit_ids', to_jsonb(credit_ids),
    'field_values', to_jsonb(field_ids),
    'group_members', to_jsonb(group_ids),
    'note_ids', to_jsonb(note_ids),
    'filled', filled,
    'waived_filled', waived_filled,
    'choices', choices,
    'replaced', replaced,
    'contact_email', contact_email
  ), trim(p_reason), p_actor)
  returning id into log_id;
  return log_id;
end;
$$;

-- ---- Undo ----

-- Same as 000200, plus: a merge can be undone only by a Super-User; what a choice replaced goes back
-- to the survivor's old value (when the survivor still has the value the merge gave it); 'membership'
-- and 'super_user' entries cannot be undone and never block the undo of an older action.
create or replace function public.undo_identity_action(p_log_id bigint, p_reason text, p_actor uuid)
  returns bigint language plpgsql security definer set search_path = '' as $$
declare
  entry public.person_identity_log;
  survivor public.people;
  loser public.people;
  patch jsonb;
  log_id bigint;
begin
  if p_reason is null or length(trim(p_reason)) = 0 or length(p_reason) > 500 then
    raise exception 'Give a reason of at most 500 characters.' using errcode = '22023';
  end if;
  select * into entry from public.person_identity_log where id = p_log_id for update;
  if entry.id is null or entry.action = 'undo' then
    raise exception 'Nothing to undo.' using errcode = '22023';
  end if;
  if entry.action = 'create' then
    raise exception 'A created person cannot be undone. Merge the person into another person instead.' using errcode = '22023';
  end if;
  if entry.action in ('membership', 'super_user') then
    raise exception 'This change cannot be undone. Make the change again instead.' using errcode = '22023';
  end if;
  if entry.action = 'merge' and not public.actor_is_super_user(p_actor) then
    raise exception 'Only a Super-User can undo a merge.' using errcode = '22023';
  end if;
  if entry.undone_at is not null then
    raise exception 'This was already undone.' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.person_identity_log later
     where later.id > entry.id and later.action not in ('undo', 'membership', 'super_user') and later.undone_at is null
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
    -- A contact email the admin took from the loser goes back, if it was not changed since.
    if jsonb_typeof(entry.moved -> 'contact_email') = 'object' then
      update public.socials set email = entry.moved -> 'contact_email' ->> 'from'
       where person_id = survivor.id and email = entry.moved -> 'contact_email' ->> 'to';
    end if;
    update public.people
       set skills = array(select x from unnest(skills) with ordinality u(x, n)
                          where x <> all(array(select jsonb_array_elements_text(entry.moved -> 'skills_added'))) order by n),
           focus_areas = array(select x from unnest(focus_areas) with ordinality u(x, n)
                          where x <> all(array(select jsonb_array_elements_text(entry.moved -> 'focus_areas_added'))) order by n),
           activity_points = greatest(0, activity_points - (entry.moved ->> 'activity_points')::integer)
     where id = survivor.id;

    -- Emails and phones: take back the promotion, move the rows back, then restore the demoted primaries.
    update public.person_emails set is_primary = false
     where id = (entry.moved ->> 'email_promoted_id')::bigint and person_id = survivor.id;
    update public.person_emails set person_id = loser.id
     where person_id = survivor.id and id in (select jsonb_array_elements_text(entry.moved -> 'email_ids')::bigint);
    update public.person_emails set is_primary = true
     where person_id = loser.id and id in (select jsonb_array_elements_text(entry.moved -> 'email_demoted_ids')::bigint)
       and not exists (select 1 from public.person_emails where person_id = loser.id and is_primary);
    update public.person_phones set is_primary = false
     where id = (entry.moved ->> 'phone_promoted_id')::bigint and person_id = survivor.id;
    update public.person_phones set person_id = loser.id
     where person_id = survivor.id and id in (select jsonb_array_elements_text(entry.moved -> 'phone_ids')::bigint);
    update public.person_phones set is_primary = true
     where person_id = loser.id and id in (select jsonb_array_elements_text(entry.moved -> 'phone_demoted_ids')::bigint)
       and not exists (select 1 from public.person_phones where person_id = loser.id and is_primary);
    update public.person_terms_acceptances set person_id = loser.id
     where person_id = survivor.id and id in (select jsonb_array_elements_text(entry.moved -> 'terms_ids')::bigint)
       and not exists (select 1 from public.person_terms_acceptances t
                        where t.person_id = loser.id and t.year = person_terms_acceptances.year);
    update public.person_report_credits set person_id = loser.id
     where person_id = survivor.id and id in (select jsonb_array_elements_text(entry.moved -> 'credit_ids')::bigint);

    -- Custom field values, group memberships and notes go back. The loser has no row for a moved field
    -- or group (it had none left after the merge), so the primary keys cannot clash.
    update public.person_field_values set person_id = loser.id
     where person_id = survivor.id and field_id in (select jsonb_array_elements_text(entry.moved -> 'field_values')::bigint)
       and not exists (select 1 from public.person_field_values l
                        where l.person_id = loser.id and l.field_id = person_field_values.field_id);
    update public.person_group_members set person_id = loser.id
     where person_id = survivor.id and group_id in (select jsonb_array_elements_text(entry.moved -> 'group_members')::bigint)
       and not exists (select 1 from public.person_group_members l
                        where l.person_id = loser.id and l.group_id = person_group_members.group_id);
    update public.person_notes set person_id = loser.id
     where person_id = survivor.id and id in (select jsonb_array_elements_text(entry.moved -> 'note_ids')::bigint);

    -- Attributes that were filled from the loser go back to blank, and attributes a choice replaced go
    -- back to the survivor's old value, unless the survivor changed them since.
    select * into survivor from public.people where id = entry.person_id;
    patch := (select coalesce(jsonb_object_agg(f.key, 'null'::jsonb), '{}'::jsonb)
                from jsonb_each(coalesce(entry.moved -> 'filled', '{}'::jsonb)) f
               where to_jsonb(survivor) -> f.key = f.value)
          || (select coalesce(jsonb_object_agg(r.key, r.value -> 'from'), '{}'::jsonb)
                from jsonb_each(coalesce(entry.moved -> 'replaced', '{}'::jsonb)) r
               where r.key <> 'level_changed_at' and to_jsonb(survivor) -> r.key = r.value -> 'to');
    perform public.person_apply_fields(survivor.id, patch);
    -- Putting the level back stamps level_changed_at; put the old stamp back too.
    if patch ? 'membership_type' and entry.moved -> 'replaced' ? 'level_changed_at' then
      update public.people set level_changed_at = (entry.moved -> 'replaced' -> 'level_changed_at' ->> 'from')::timestamptz
       where id = survivor.id;
    end if;
    if (entry.moved ->> 'waived_filled')::boolean then
      update public.people set next_pay_waived = false where id = survivor.id;
    end if;

  elsif entry.action = 'detach_login' then
    -- The new person must be as the detach left it.
    if not public.person_untouched(entry.other_person_id,
         array(select jsonb_array_elements_text(entry.moved -> 'logins')::uuid)) then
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

  elsif entry.action = 'branch' then
    if not public.person_untouched(entry.other_person_id,
         array(select jsonb_array_elements_text(entry.moved -> 'logins')::uuid)) then
      raise exception 'The new person has changed since. Merge the two people instead.' using errcode = '22023';
    end if;
    update public.people set auth_user_id = null where id = entry.other_person_id;
    update public.person_logins set person_id = entry.person_id, linked_at = now(), linked_by = p_actor
     where person_id = entry.other_person_id
       and auth_user_id in (select jsonb_array_elements_text(entry.moved -> 'logins')::uuid);
    -- If the main login of the origin moved, it is the main login again.
    update public.people set auth_user_id = (entry.moved ->> 'from_primary')::uuid
     where id = entry.person_id and (entry.moved ->> 'from_primary') is not null
       and (entry.moved ->> 'from_primary')::uuid in (select jsonb_array_elements_text(entry.moved -> 'logins')::uuid);
    update public.people set merged_into = entry.person_id, merged_at = now() where id = entry.other_person_id;

  elsif entry.action = 'assign_reports' then
    if (entry.moved ->> 'credited')::boolean then
      delete from public.person_report_credits
       where person_id = entry.person_id
         and response_id in (select jsonb_array_elements_text(entry.moved -> 'report_ids')::bigint);
    else
      update public.form_responses set user_id = null
       where user_id = (entry.moved ->> 'login')::uuid
         and id in (select jsonb_array_elements_text(entry.moved -> 'report_ids')::bigint);
    end if;
  end if;

  update public.person_identity_log set undone_at = now(), undone_by = p_actor where id = entry.id;
  insert into public.person_identity_log (action, person_id, other_person_id, undoes, moved, reason, actor)
  values ('undo', entry.person_id, entry.other_person_id, entry.id, '{}'::jsonb, trim(p_reason), p_actor)
  returning id into log_id;
  return log_id;
end;
$$;

-- ---- Members roster ----

-- Same columns as 000200. Emails and phones are now returned for every listed person: a society's
-- members may see each other's contact details (Societies Act). people.share_contact is no longer read.
create or replace function public.member_roster()
  returns table (
    id bigint, member_no text, display_name text, person_type text, membership_type text,
    pronouns text, biography text, photo_path text, emails text[], phones text[],
    level_name text, level_colour text, groups jsonb, fields jsonb)
  language sql stable security definer set search_path = '' as $$
  select p.id, p.member_no, p.display_name, p.person_type, p.membership_type, p.pronouns, p.biography, p.photo_path,
         coalesce((select array_agg(e.email order by e.is_primary desc, e.id) from public.person_emails e where e.person_id = p.id), '{}'),
         coalesce((select array_agg(h.number order by h.is_primary desc, h.id) from public.person_phones h where h.person_id = p.id), '{}'),
         l.name, l.colour,
         coalesce((select jsonb_agg(jsonb_build_object('name', g.name, 'role', m.role) order by g.name, g.id)
                     from public.person_group_members m
                     join public.person_groups g on g.id = m.group_id
                    where m.person_id = p.id and g.visible_to_members and not g.archived), '[]'::jsonb),
         coalesce((select jsonb_agg(jsonb_build_object('key', d.key, 'label', d.label, 'type', d.field_type, 'value', v.value)
                                    order by d.sort_order, d.id)
                     from public.person_field_values v
                     join public.person_field_definitions d on d.id = v.field_id
                    where v.person_id = p.id and d.visibility = 'roster' and not d.archived), '[]'::jsonb)
    from public.people p
    join public.membership_levels l on l.code = p.membership_type
   where p.merged_into is null and l.shown_in_roster
     and ((auth.jwt() -> 'app_metadata' ->> 'authenticated') = 'true' or (auth.jwt() ->> 'role') = 'service_role')
   order by lower(p.display_name), p.id;
$$;

-- ---- Dashboard (admin, through the server) ----

-- As in 000200, plus the Pending state. A member is pending when the level requires approval and the
-- person is not approved yet (membership_approved_at is null). Terms are not part of the rule: the
-- server refuses an approval without this year's terms. Pending is checked before every other state
-- of a person with a level. A lifetime member is one whose level has
-- renewal_mode 'never'. byState gains 'pending'; pendingList has the shape of dueSoon plus approvedAt
-- (timestamp or null) and termsAccepted (boolean), ordered by name.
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
    'totalActive', (select count(*) from s),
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

revoke execute on function public.login_is_approved_admin(uuid) from public, anon, authenticated;
revoke execute on function public.person_super_user_effective(bigint) from public, anon, authenticated;
revoke execute on function public.actor_is_super_user(uuid) from public, anon, authenticated;
revoke execute on function public.set_super_user(bigint, boolean, text, uuid) from public, anon, authenticated;
revoke execute on function public.person_apply_fields(bigint, jsonb) from public, anon, authenticated;
revoke execute on function public.person_untouched(bigint, uuid[]) from public, anon, authenticated;
revoke execute on function public.merge_people(bigint, bigint, text, uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.undo_identity_action(bigint, text, uuid) from public, anon, authenticated;
revoke execute on function public.member_roster() from public, anon;
revoke execute on function public.membership_dashboard() from public, anon, authenticated;
grant execute on function public.actor_is_super_user(uuid) to service_role;
grant execute on function public.set_super_user(bigint, boolean, text, uuid) to service_role;
grant execute on function public.merge_people(bigint, bigint, text, uuid, jsonb) to service_role;
grant execute on function public.undo_identity_action(bigint, text, uuid) to service_role;
grant execute on function public.member_roster() to authenticated, service_role;
grant execute on function public.membership_dashboard() to service_role;

notify pgrst, 'reload schema';
