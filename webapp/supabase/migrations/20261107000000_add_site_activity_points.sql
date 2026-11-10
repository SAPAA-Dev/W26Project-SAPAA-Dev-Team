-- US 1.0.5: set the report point value for each site. A human runs this file
-- in the Supabase dashboard before the app deploys. Safe to run twice.

alter table public.sites_pa
  add column if not exists sir_points integer not null default 5;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'sites_pa_activity_points_valid'
      and conrelid = 'public.sites_pa'::regclass
  ) then
    alter table public.sites_pa
      add constraint sites_pa_activity_points_valid check (sir_points >= 0);
  end if;
end;
$$;

comment on column public.sites_pa.sir_points is
  'US 1.0.5: points for one active site inspection report at this site.';
notify pgrst, 'reload schema';
