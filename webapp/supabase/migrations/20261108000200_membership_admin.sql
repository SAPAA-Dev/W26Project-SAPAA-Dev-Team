-- US 1.0.7 (Frank's F016): membership administration. See docs/person-management.md.
-- Run after 20261108000100_person_profile.sql.
--
-- An admin defines the membership levels (replacing the fixed five), custom person fields, groups or
-- committees, and keeps private notes on a person. A member sees only the levels, groups and field
-- values that are meant for members. Every write goes through the server (service role). A merge also
-- moves custom field values, group memberships and notes, and an undo moves exactly those back. The
-- members roster shows the level, the visible groups and the roster custom fields.
--
-- A human runs this file in the Supabase dashboard. Every step is safe to run twice. Green reviews it.
-- Do not run 20261108000100 again after this file without running this file again: 000100 restores
-- the older merge_people, undo_identity_action and member_roster.

-- ---- Membership levels ----

create table if not exists public.membership_levels (
  code text primary key check (code ~ '^[a-z][a-z0-9_]{1,39}$'),
  name text not null check (length(trim(name)) between 1 and 60),
  description text check (length(description) <= 500),
  -- null = never expires (for example a lifetime membership).
  renewal_months integer check (renewal_months between 1 and 600),
  grace_days integer not null default 30 check (grace_days between 0 and 365),
  requires_approval boolean not null default false,
  active boolean not null default true,
  shown_in_roster boolean not null default true,
  colour text not null default 'forest' check (colour in ('forest', 'sage', 'honey', 'clay', 'sky', 'stone')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.membership_levels (code, name, renewal_months, sort_order) values
  ('paid_annual', 'Paid annual', 12, 1),
  ('in_kind_annual', 'In-kind annual', 12, 2),
  ('lifetime', 'Lifetime', null, 3),
  ('invited_guest', 'Invited guest', 12, 4),
  ('goa_staff', 'GoA staff', 12, 5)
on conflict (code) do nothing;

-- The fixed list of five becomes a link to the levels. A level in use cannot be deleted, only made
-- inactive; a changed code follows. The old check has an automatic name, so find it by its column.
do $$
declare
  c record;
begin
  for c in
    select con.conname
      from pg_constraint con
      join pg_attribute a on a.attrelid = con.conrelid and a.attnum = any (con.conkey)
     where con.conrelid = 'public.people'::regclass and con.contype = 'c' and a.attname = 'membership_type'
  loop
    execute format('alter table public.people drop constraint %I', c.conname);
  end loop;
  if not exists (select 1 from pg_constraint where conname = 'people_membership_type_fkey') then
    alter table public.people add constraint people_membership_type_fkey
      foreign key (membership_type) references public.membership_levels (code) on update cascade on delete restrict;
  end if;
end;
$$;

-- ---- Member since, and when the level last changed ----

alter table public.people add column if not exists member_since date;
alter table public.people add column if not exists level_changed_at timestamptz;

-- People who already have a level have been members since they were created. Only fills blanks.
update public.people set member_since = (created_at at time zone 'America/Edmonton')::date
 where member_since is null and membership_type is not null;

-- A change of level stamps level_changed_at. The first level a person gets also sets member_since
-- (Edmonton date), unless it is already set. A level code renamed by the foreign key cascade is not a
-- change of level (it runs one trigger level deeper).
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
  return new;
end;
$$;

drop trigger if exists people_level_changed on public.people;
create trigger people_level_changed
  before update of membership_type on public.people
  for each row execute function public.people_level_changed();

-- Same as 000100, plus member_since.
create or replace function public.person_apply_fields(p_id bigint, p_patch jsonb)
  returns void language sql security definer set search_path = '' as $$
  update public.people p set
    first_name = r.first_name, last_name = r.last_name, other_names = r.other_names, nickname = r.nickname,
    pronouns = r.pronouns, preferred_login = r.preferred_login,
    address_street = r.address_street, address_city = r.address_city, address_province = r.address_province,
    address_postal_code = r.address_postal_code, address_country = r.address_country,
    nearest_leap_year = r.nearest_leap_year, biography = r.biography, photo_path = r.photo_path,
    emergency_name = r.emergency_name, emergency_relationship = r.emergency_relationship,
    emergency_phone = r.emergency_phone, emergency_notes = r.emergency_notes,
    membership_type = r.membership_type, next_pay_due = r.next_pay_due, member_since = r.member_since
  from public.people b, lateral jsonb_populate_record(b, p_patch) r
  where b.id = p_id and p.id = p_id;
$$;

-- ---- Custom fields ----

-- Select options: 1 to 50 of them, each 1 to 80 characters.
create or replace function public.field_options_valid(p_options text[])
  returns boolean language sql immutable set search_path = '' as $$
  select coalesce(cardinality(p_options), 0) between 1 and 50
     and not exists (select 1 from unnest(p_options) x where x is null or length(trim(x)) not between 1 and 80);
$$;

create table if not exists public.person_field_definitions (
  id bigint generated by default as identity primary key,
  key text not null unique check (key ~ '^[a-z][a-z0-9_]{1,39}$'),
  label text not null check (length(trim(label)) between 1 and 80),
  help_text text check (length(help_text) <= 300),
  field_type text not null check (field_type in
    ('text', 'long_text', 'number', 'date', 'select', 'multi_select', 'checkbox', 'url', 'email', 'phone')),
  options text[],
  required boolean not null default false,
  -- admin: only admins. member: the person and admins. roster: also every approved member, in the roster.
  visibility text not null default 'admin' check (visibility in ('admin', 'member', 'roster')),
  member_editable boolean not null default false,
  -- Person types this field applies to. null = all.
  applies_to text[] check (cardinality(applies_to) >= 1 and applies_to <@ array['individual', 'household', 'organization']),
  sort_order integer not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  constraint person_field_definitions_options_check check (
    case when field_type in ('select', 'multi_select') then public.field_options_valid(options)
         else coalesce(cardinality(options), 0) = 0 end)
);

-- Archived fields keep their values; they are only hidden. A deleted definition takes its values.
create table if not exists public.person_field_values (
  person_id bigint not null references public.people (id) on delete restrict,
  field_id bigint not null references public.person_field_definitions (id) on delete cascade,
  -- text, number, boolean or an array (multi_select). Never null (clear a value by deleting the row).
  value jsonb not null check (jsonb_typeof(value) in ('string', 'number', 'boolean', 'array')),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (person_id, field_id)
);

create index if not exists person_field_values_field_idx on public.person_field_values (field_id);
create index if not exists person_field_values_updated_by_idx on public.person_field_values (updated_by) where updated_by is not null;

-- ---- Groups and committees ----

create table if not exists public.person_groups (
  id bigint generated by default as identity primary key,
  name text not null unique check (length(trim(name)) between 1 and 80),
  description text check (length(description) <= 500),
  kind text not null default 'committee' check (kind in ('committee', 'team', 'interest', 'household', 'other')),
  visible_to_members boolean not null default true,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.person_group_members (
  group_id bigint not null references public.person_groups (id) on delete cascade,
  person_id bigint not null references public.people (id) on delete restrict,
  role text check (length(role) <= 60),
  joined_at date not null default ((now() at time zone 'America/Edmonton')::date),
  added_by uuid references auth.users (id) on delete set null,
  primary key (group_id, person_id)
);

create index if not exists person_group_members_person_idx on public.person_group_members (person_id);
create index if not exists person_group_members_added_by_idx on public.person_group_members (added_by) where added_by is not null;

-- ---- Admin notes ----

create table if not exists public.person_notes (
  id bigint generated by default as identity primary key,
  person_id bigint not null references public.people (id) on delete restrict,
  body text not null check (length(trim(body)) between 1 and 2000),
  pinned boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists person_notes_person_idx on public.person_notes (person_id, pinned desc, created_at desc);
create index if not exists person_notes_created_by_idx on public.person_notes (created_by) where created_by is not null;

-- ---- Access ----

alter table public.membership_levels enable row level security;
alter table public.person_field_definitions enable row level security;
alter table public.person_field_values enable row level security;
alter table public.person_groups enable row level security;
alter table public.person_group_members enable row level security;
alter table public.person_notes enable row level security;
revoke all on public.membership_levels, public.person_field_definitions, public.person_field_values,
  public.person_groups, public.person_group_members, public.person_notes from anon, authenticated;
grant select, insert, update, delete on public.membership_levels, public.person_field_definitions,
  public.person_field_values, public.person_groups, public.person_group_members, public.person_notes to service_role;

-- True when a field is one a member may see in their own values: member or roster visibility, not archived.
-- A function, because members have no access to the definitions table.
create or replace function public.field_visible_to_member(p_field bigint) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.person_field_definitions d
                  where d.id = p_field and d.visibility in ('member', 'roster') and not d.archived);
$$;

revoke execute on function public.field_visible_to_member(bigint) from public, anon;
grant execute on function public.field_visible_to_member(bigint) to authenticated, service_role;

-- A signed-in user reads the active levels, the groups meant for members, and their own group rows
-- and field values. Admin notes and the definitions table are for the server only.
grant select on public.membership_levels, public.person_groups, public.person_group_members, public.person_field_values
  to authenticated;

drop policy if exists "users read the active levels" on public.membership_levels;
create policy "users read the active levels"
  on public.membership_levels for select to authenticated
  using (active);

drop policy if exists "users read the groups meant for members" on public.person_groups;
create policy "users read the groups meant for members"
  on public.person_groups for select to authenticated
  using (visible_to_members and not archived);

drop policy if exists "users read their own group memberships" on public.person_group_members;
create policy "users read their own group memberships"
  on public.person_group_members for select to authenticated
  using (
    person_id = (select public.current_person_id())
    and group_id in (select g.id from public.person_groups g)
  );

drop policy if exists "users read their own visible field values" on public.person_field_values;
create policy "users read their own visible field values"
  on public.person_field_values for select to authenticated
  using (
    person_id = (select public.current_person_id())
    and (select public.field_visible_to_member(field_id))
  );

-- ---- A person made by detach_login or branch_person is untouched ----
-- Same as 000100, plus the new tables.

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
              or not (row(p.first_name, p.last_name, p.other_names, p.nickname, p.pronouns, p.preferred_login,
                          p.address_street, p.address_city, p.address_province, p.address_postal_code, p.address_country,
                          p.nearest_leap_year, p.biography, p.photo_path, p.emergency_name, p.emergency_relationship,
                          p.emergency_phone, p.emergency_notes, p.membership_type, p.next_pay_due) is null)))
  );
$$;

-- ---- Merge: now also moves custom field values, group memberships and notes ----

-- A field both people have keeps the survivor's value (the loser's stays on the loser). A group both
-- are in keeps the survivor's row. moved.field_values holds the field ids, moved.group_members the
-- group ids and moved.note_ids the note ids that moved.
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
  fillable constant text[] := array['first_name', 'last_name', 'other_names', 'nickname', 'pronouns', 'preferred_login',
    'address_street', 'address_city', 'address_province', 'address_postal_code', 'address_country',
    'nearest_leap_year', 'biography', 'photo_path', 'emergency_name', 'emergency_relationship',
    'emergency_phone', 'emergency_notes', 'membership_type', 'next_pay_due', 'member_since'];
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

  -- Blank attributes of the survivor are filled from the loser. What was filled is kept for the undo.
  filled := (select coalesce(jsonb_object_agg(l.key, l.value), '{}'::jsonb)
               from jsonb_each(to_jsonb(loser)) l
               join jsonb_each(to_jsonb(survivor)) s using (key)
              where l.key = any(fillable) and s.value = 'null'::jsonb and l.value <> 'null'::jsonb);
  waived_filled := filled ? 'membership_type' and loser.next_pay_waived and not survivor.next_pay_waived;
  perform public.person_apply_fields(p_survivor, filled);
  -- A level filled in above can set member_since by the trigger. Record it too, so the undo blanks it.
  if survivor.member_since is null and not filled ? 'member_since' then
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
    'waived_filled', waived_filled
  ), trim(p_reason), p_actor)
  returning id into log_id;
  return log_id;
end;
$$;

-- ---- Undo ----

-- Same as 000100, plus: field values, group memberships and notes go back to the loser. Only rows
-- still on the survivor move back.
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

    -- Attributes that were filled from the loser go back to blank, unless the survivor changed them since.
    select * into survivor from public.people where id = entry.person_id;
    patch := (select coalesce(jsonb_object_agg(f.key, 'null'::jsonb), '{}'::jsonb)
                from jsonb_each(coalesce(entry.moved -> 'filled', '{}'::jsonb)) f
               where to_jsonb(survivor) -> f.key = f.value);
    perform public.person_apply_fields(survivor.id, patch);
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

-- The columns changed, so the old function is dropped first. Active people whose level is shown in
-- the roster, for approved members. The groups are the ones meant for members; the fields are the
-- custom fields with roster visibility that the person has a value for. Everything else is as before:
-- emails and phones are null unless the person chose to share them, and the caller's JWT must say
-- app_metadata.authenticated = true (the server, with the service role, may call it too).
drop function if exists public.member_roster();
create function public.member_roster()
  returns table (
    id bigint, member_no text, display_name text, person_type text, membership_type text,
    pronouns text, biography text, photo_path text, emails text[], phones text[],
    level_name text, level_colour text, groups jsonb, fields jsonb)
  language sql stable security definer set search_path = '' as $$
  select p.id, p.member_no, p.display_name, p.person_type, p.membership_type, p.pronouns, p.biography, p.photo_path,
         case when p.share_contact then
           coalesce((select array_agg(e.email order by e.is_primary desc, e.id) from public.person_emails e where e.person_id = p.id), '{}')
         end,
         case when p.share_contact then
           coalesce((select array_agg(h.number order by h.is_primary desc, h.id) from public.person_phones h where h.person_id = p.id), '{}')
         end,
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

-- One json object, keys as the TypeScript MembershipDashboard (the dueSoon and lapsed items also carry
-- memberSince, a date or null, and levelChangedAt, a timestamp or null), so the server can return it as it is.
-- "Today" is Edmonton time. A member is an active (not merged) person with a level. State of a member:
-- lifetime (the level never expires), waived, else by next_pay_due: current (no due date, or more than
-- 30 days away), due_soon (today up to 30 days), overdue (past due, within the level's grace days),
-- lapsed (past due by more than the grace days). A person with no level is none.
create or replace function public.membership_dashboard()
  returns jsonb language sql stable security definer set search_path = '' as $$
  with t as (select (now() at time zone 'America/Edmonton')::date as today),
  s as (
    select p.id, p.member_no, p.display_name, p.membership_type, p.next_pay_due, p.created_at,
           p.member_since, p.level_changed_at,
           case
             when l.code is null then 'none'
             when l.renewal_months is null then 'lifetime'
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

revoke execute on function public.person_untouched(bigint, uuid[]) from public, anon, authenticated;
revoke execute on function public.merge_people(bigint, bigint, text, uuid) from public, anon, authenticated;
revoke execute on function public.undo_identity_action(bigint, text, uuid) from public, anon, authenticated;
revoke execute on function public.member_roster() from public, anon;
revoke execute on function public.membership_dashboard() from public, anon, authenticated;
grant execute on function public.merge_people(bigint, bigint, text, uuid) to service_role;
grant execute on function public.undo_identity_action(bigint, text, uuid) to service_role;
grant execute on function public.member_roster() to authenticated, service_role;
grant execute on function public.membership_dashboard() to service_role;

notify pgrst, 'reload schema';
