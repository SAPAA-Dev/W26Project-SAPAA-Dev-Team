-- #637: the photo-reuse guard from 20261120180000 returned "The site is being changed" whenever
-- the site row was locked, also during a routine archive, restore or rename, which lock the row
-- for update. This keeps the guard's no-wait lock but retries it for up to about one second, so
-- only a permanent delete (which holds the row for the whole delete) still returns the conflict.
-- Only the function body changes; the triggers from 20261120180000 keep calling it.
-- PoC project only (site_conditions and work_order_assignments). Safe to run twice.

create or replace function public.guard_site_delete_photo_reuse()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
declare
  candidate_path text;
  attempt integer;
begin
  if tg_op = 'UPDATE'
     and to_jsonb(new)->'photo_path' is not distinct from to_jsonb(old)->'photo_path'
     and to_jsonb(new)->'resolved_photo_path' is not distinct from to_jsonb(old)->'resolved_photo_path'
     and to_jsonb(new)->'site_id' is not distinct from to_jsonb(old)->'site_id'
     and to_jsonb(new)->'work_order_id' is not distinct from to_jsonb(old)->'work_order_id' then
    return new;
  end if;
  if new.photo_path is null and to_jsonb(new)->>'resolved_photo_path' is null then
    return new;
  end if;

  -- A writer can already hold an order/assignment lock, while a site delete holds
  -- the site first. Never wait in that opposite order: abort the writer for retry
  -- and release its locks, so the delete can finish without a deadlock.
  -- #637: archive, restore and rename also lock the site row for a few milliseconds.
  -- Retry the no-wait lock for up to about a second so only a long-running permanent
  -- delete returns the conflict. Each try is still nowait, so no lock wait can deadlock.
  for attempt in 1..20 loop
    begin
      if tg_table_name = 'site_conditions' then
        perform 1 from public.sites_pa where id = new.site_id for key share nowait;
      else
        perform 1 from public.sites_pa sites
        join public.work_orders orders on orders.site_id = sites.id
        where orders.id = new.work_order_id for key share of sites nowait;
      end if;
      exit;
    exception when lock_not_available then
      if attempt = 20 then
        raise exception 'The site is being changed. Reload and try again.' using errcode = 'PT409';
      end if;
      perform pg_sleep(0.05);
    end;
  end loop;

  for candidate_path in
    select distinct paths.photo_path from (values
      (to_jsonb(new)->>'photo_path'), (to_jsonb(new)->>'resolved_photo_path')
    ) paths(photo_path) where nullif(btrim(paths.photo_path), '') is not null order by paths.photo_path
  loop
    perform pg_advisory_xact_lock(hashtextextended('site-photo-cleanup:' || candidate_path, 0));
    if exists (select 1 from public.site_photo_cleanup where photo_path = candidate_path) then
      raise exception 'This photo belongs to a deleted site. Upload a new photo.' using errcode = '23514';
    end if;
  end loop;
  return new;
end;
$$;
