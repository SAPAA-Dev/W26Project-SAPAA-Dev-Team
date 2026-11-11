-- v4.0 proof of concept: US 9.0.4, organization certification types.
-- For the proof of concept Supabase project only. Do not run it on production: it references
-- public.organizations from 20261102000000_create_poc_sites_assets_conditions.sql, which must run
-- first. organization_admins records which approved app admins manage each organization; a person
-- inserts the first row by hand (see docs/proposed-certification-schema.md). A certification type
-- name is unique within its organization, ignoring letter case. Every read and write goes through
-- /api/v1 with the service role after the caller check, so RLS is on with no policies. A human runs
-- this file by hand in the PoC Supabase project. Safe to run twice.

create table if not exists public.organization_admins (
  organization_id bigint not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  added_by uuid references auth.users(id) on delete set null,
  added_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create index if not exists organization_admins_user_id_idx on public.organization_admins(user_id);
alter table public.organization_admins enable row level security;
revoke all on public.organization_admins from anon, authenticated;
grant select, insert, update, delete on public.organization_admins to service_role;

create table if not exists public.certification_types (
  id bigint generated always as identity primary key,
  organization_id bigint not null references public.organizations(id) on delete cascade,
  name text not null,
  description text not null default '',
  issuer text not null default '',
  expiry_required boolean not null default true,
  constraint certification_types_name_check
    check (name = btrim(name) and char_length(name) between 1 and 200),
  constraint certification_types_description_check check (char_length(description) <= 4000),
  constraint certification_types_issuer_check check (char_length(issuer) <= 200)
);

create unique index if not exists certification_types_organization_name_key
  on public.certification_types (organization_id, lower(name));

alter table public.certification_types enable row level security;
revoke all on public.certification_types from anon, authenticated;
grant select, insert, update, delete on public.certification_types to service_role;
grant usage, select on sequence public.certification_types_id_seq to service_role;

notify pgrst, 'reload schema';
