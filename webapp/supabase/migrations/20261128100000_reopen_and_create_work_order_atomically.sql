-- #682: reopen and create work orders in one transaction each, so a failed write cannot leave a
-- closed order without its confirmations or a new order without its linked conditions.
-- Apply only to the proof of concept database. Safe to run twice.

-- The row lock serializes reopen with close, delete and clock-in, which take the same lock.
create or replace function public.reopen_work_order(reopen_order_id bigint)
returns void
language plpgsql
set search_path = ''
as $$
declare
  order_status text;
  order_deleted_at timestamptz;
begin
  select work_order.status, work_order.deleted_at
    into order_status, order_deleted_at
  from public.work_orders as work_order
  where work_order.id = reopen_order_id
  for update;

  if not found or order_deleted_at is not null then
    raise exception using errcode = 'PT404', message = 'Work order not found.';
  end if;
  if order_status is distinct from 'closed' then
    raise exception using errcode = 'PT409', message = 'The work order is not closed.';
  end if;

  update public.work_order_assignments
  set status = 'assigned', confirmed_at = null, confirmed_by = null
  where work_order_id = reopen_order_id
    and status = 'confirmed';

  update public.work_orders
  set status = 'open', closed_at = null
  where id = reopen_order_id;
end;
$$;

revoke all on function public.reopen_work_order(bigint) from public, anon, authenticated;
grant execute on function public.reopen_work_order(bigint) to service_role;

-- The server validates the input and the conditions first, for clear messages. This function
-- links only conditions that are still open, unlinked and at the site. If one changed in the
-- meantime, the exception rolls back the new order too.
create or replace function public.create_work_order(
  order_site_id bigint,
  order_asset_id bigint,
  order_kind text,
  order_title text,
  order_location_note text,
  order_target_date date,
  order_estimated_hours numeric,
  order_skills_needed text[],
  actor_id uuid,
  condition_ids bigint[]
)
returns public.work_orders
language plpgsql
set search_path = ''
as $$
declare
  created public.work_orders;
  linked_count integer;
begin
  insert into public.work_orders (
    site_id, asset_id, kind, title, location_note, target_date, estimated_hours, skills_needed, created_by
  )
  values (
    order_site_id, order_asset_id, order_kind, order_title, order_location_note, order_target_date,
    order_estimated_hours, coalesce(order_skills_needed, '{}'), actor_id
  )
  returning * into created;

  if coalesce(cardinality(condition_ids), 0) > 0 then
    update public.site_conditions
    set work_order_id = created.id, status = 'in_work_order'
    where id = any (condition_ids)
      and site_id = order_site_id
      and work_order_id is null
      and status <> 'resolved';
    get diagnostics linked_count = row_count;

    if linked_count <> (select count(distinct condition_id) from unnest(condition_ids) as condition_id) then
      raise exception using errcode = 'PT409',
        message = 'A condition changed while saving the work order. Nothing was saved.';
    end if;
  end if;

  return created;
end;
$$;

revoke all on function public.create_work_order(bigint, bigint, text, text, text, date, numeric, text[], uuid, bigint[])
  from public, anon, authenticated;
grant execute on function public.create_work_order(bigint, bigint, text, text, text, date, numeric, text[], uuid, bigint[])
  to service_role;

notify pgrst, 'reload schema';
