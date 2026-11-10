-- v4.0 proof of concept (organizational stewards): US 8.0.2, 8.0.3, 8.0.6, 10.0.2, 10.0.3 and 10.0.4.
-- Organizations own sites. A site has fixed assets (a gate and its signs, a trail). Volunteers report
-- site conditions with a pin and a photo, and an admin reviews them and links them to work orders.
-- Every read and write goes through /api/v1 with the service role after the caller check, so RLS is on
-- with no policies: the anon and authenticated roles see nothing. A human runs this file by hand in the
-- PoC Supabase project. Safe to run twice.

create table if not exists public.organizations (
  id bigint generated always as identity primary key,
  name text not null unique,
  created_at timestamptz not null default now(),
  constraint organizations_name_not_blank check (btrim(name) <> '')
);
alter table public.organizations enable row level security;

-- The two panel organizations of the Riverlot 56 field test.
insert into public.organizations (name)
values ('Edmonton Area Land Trust'), ('Riverlot 56 Natural Area Society')
on conflict (name) do nothing;

-- US 8.0.2: a site added by hand belongs to an organization. Government sites have none.
alter table public.sites_pa
  add column if not exists organization_id bigint references public.organizations (id) on delete set null;
create index if not exists sites_pa_organization_id_idx on public.sites_pa (organization_id);

-- US 8.0.6: fixed assets. A sign on a gate has the gate as its parent, so the gate knows it has 3 signs.
create table if not exists public.site_assets (
  id bigint generated always as identity primary key,
  site_id bigint not null references public.sites_pa (id) on delete cascade,
  parent_asset_id bigint references public.site_assets (id) on delete cascade,
  kind text not null,
  name text not null default '',
  -- PDF Input 7: owned outright, on loan, or placed on site but not owned.
  ownership text not null default 'owned',
  lock_status text,
  latitude double precision,
  longitude double precision,
  notes text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint site_assets_kind_check
    check (kind in ('gate', 'sign', 'shelter', 'outhouse', 'trail', 'building', 'other')),
  constraint site_assets_ownership_check
    check (ownership in ('owned', 'on_loan', 'on_site_not_owned')),
  constraint site_assets_lock_status_check
    check (lock_status is null or lock_status in ('locked', 'unlocked', 'missing')),
  constraint site_assets_location_check
    check (
      (latitude is null and longitude is null)
      or (latitude between -90 and 90 and longitude between -180 and 180)
    )
);
create index if not exists site_assets_site_id_idx on public.site_assets (site_id);
create index if not exists site_assets_parent_asset_id_idx on public.site_assets (parent_asset_id);
alter table public.site_assets enable row level security;

-- US 10.0.4 (and 10.0.1, 10.0.5, 11.0.x for the other teams): one job at one site.
create table if not exists public.work_orders (
  id bigint generated always as identity primary key,
  site_id bigint not null references public.sites_pa (id) on delete cascade,
  asset_id bigint references public.site_assets (id) on delete set null,
  kind text not null default 'repair',
  title text not null,
  location_note text not null default '',
  target_date date,
  estimated_hours numeric(6, 2),
  skills_needed text[] not null default '{}',
  status text not null default 'open',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  constraint work_orders_kind_check check (kind in ('repair', 'standing', 'education')),
  constraint work_orders_status_check check (status in ('open', 'closed', 'combined')),
  constraint work_orders_title_not_blank check (btrim(title) <> ''),
  constraint work_orders_estimated_hours_check check (estimated_hours is null or estimated_hours >= 0)
);
create index if not exists work_orders_site_id_idx on public.work_orders (site_id);
create index if not exists work_orders_asset_id_idx on public.work_orders (asset_id);
alter table public.work_orders enable row level security;

-- US 10.0.2 and 10.0.3: a problem a volunteer saw, with a pin and an optional photo.
-- A condition does not create a work order on its own (PDF Proc 1); an admin links it after review.
create table if not exists public.site_conditions (
  id bigint generated always as identity primary key,
  site_id bigint not null references public.sites_pa (id) on delete cascade,
  asset_id bigint references public.site_assets (id) on delete set null,
  category text not null,
  description text not null default '',
  severity text,
  status text not null default 'reported',
  latitude double precision not null,
  longitude double precision not null,
  -- Key in the site-condition-photos bucket: <user id>/<upload id>.<ext>.
  photo_path text,
  reporter_user_id uuid references auth.users (id) on delete set null,
  reporter_name text not null default '',
  reporter_phone text not null default '',
  observed_at timestamptz not null default now(),
  -- The standing inspection order the volunteer was on (US 10.0.1), if any.
  inspection_order_id bigint references public.work_orders (id) on delete set null,
  -- The repair order that fixes it (US 10.0.4, 10.0.5). At most one.
  work_order_id bigint references public.work_orders (id) on delete set null,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint site_conditions_category_check
    check (category in (
      'fallen_tree', 'missing_sign', 'damaged_asset', 'flooding',
      'trail_erosion', 'litter', 'suspicious_activity', 'other'
    )),
  constraint site_conditions_severity_check check (severity is null or severity in ('low', 'medium', 'high')),
  constraint site_conditions_status_check
    check (status in ('reported', 'reviewed', 'in_work_order', 'resolved')),
  constraint site_conditions_location_check
    check (latitude between -90 and 90 and longitude between -180 and 180)
);
create index if not exists site_conditions_site_id_idx on public.site_conditions (site_id);
create index if not exists site_conditions_asset_id_idx on public.site_conditions (asset_id);
create index if not exists site_conditions_inspection_order_id_idx on public.site_conditions (inspection_order_id);
create index if not exists site_conditions_work_order_id_idx on public.site_conditions (work_order_id);
alter table public.site_conditions enable row level security;

-- US 10.0.2: condition photos. Private; the API hands out one-use signed upload and read URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-condition-photos',
  'site-condition-photos',
  false,
  15728640, -- 15 MiB
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

notify pgrst, 'reload schema';
