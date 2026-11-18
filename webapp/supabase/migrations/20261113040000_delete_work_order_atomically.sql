-- US 11.0.4 review fixes: deleting a closed order hides it and returns its linked conditions
-- to reviewed in one transaction. A failed write rolls back the whole delete. Apply only to the
-- proof of concept database. Safe to run twice.

create or replace function public.delete_work_order(delete_order_id bigint, actor_id uuid)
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
  where work_order.id = delete_order_id
  for update;

  if not found or order_deleted_at is not null then
    raise exception using errcode = 'PT404', message = 'Work order not found.';
  end if;
  if order_status is distinct from 'closed' then
    raise exception using errcode = 'PT409', message = 'Close the work order before you delete it.';
  end if;

  update public.site_conditions
  set work_order_id = null,
      status = 'reviewed',
      resolved_photo_path = null,
      reviewed_by = actor_id,
      reviewed_at = now()
  where work_order_id = delete_order_id;

  update public.work_orders
  set deleted_at = now()
  where id = delete_order_id;
end;
$$;

revoke all on function public.delete_work_order(bigint, uuid) from public, anon, authenticated;
grant execute on function public.delete_work_order(bigint, uuid) to service_role;

notify pgrst, 'reload schema';
