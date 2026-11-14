-- F006 AT4: NULL uses the bundled content. A saved object with an empty summary
-- means the admin cleared the description.
alter table public.sites_pa
  add column if not exists about_area jsonb
  constraint sites_pa_about_area_object_check
  check (about_area is null or jsonb_typeof(about_area) = 'object');

notify pgrst, 'reload schema';
