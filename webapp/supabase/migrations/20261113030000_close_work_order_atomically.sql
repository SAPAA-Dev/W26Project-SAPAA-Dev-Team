-- US 11.0.4 review fixes: closing an order needs a complete report with an after photo, the
-- order, its conditions and its assignments change in one transaction, and a clock-in cannot
-- race the close. Apply only to the proof of concept database. Safe to run twice.

alter table public.site_conditions
  add column if not exists resolved_photo_path text;

-- A clock-in takes the same work_orders row lock as close_work_order. If the close holds the
-- lock, this wait ends on a closed order and the insert stops. If this insert holds the lock,
-- the close waits and then sees the running entry.
create or replace function public.check_work_order_time_entry()
returns trigger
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
  where work_order.id = new.work_order_id
  for update;

  if not found or order_deleted_at is not null or order_status is distinct from 'open' then
    raise exception using errcode = 'PT409', message = 'The work order is not open.';
  end if;

  return new;
end;
$$;

revoke all on function public.check_work_order_time_entry() from public, anon, authenticated;
grant execute on function public.check_work_order_time_entry() to service_role;

drop trigger if exists check_work_order_time_entry on public.work_order_time_entries;
create trigger check_work_order_time_entry
before insert on public.work_order_time_entries
for each row execute function public.check_work_order_time_entry();

-- One transaction for the whole close. The row lock serializes close and clock-in, and a failed
-- write rolls everything back, so the order cannot stay closed with open conditions or people.
create or replace function public.close_work_order(close_order_id bigint, actor_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  order_status text;
  order_deleted_at timestamptz;
  resolution_photo text;
begin
  select work_order.status, work_order.deleted_at
    into order_status, order_deleted_at
  from public.work_orders as work_order
  where work_order.id = close_order_id
  for update;

  if not found or order_deleted_at is not null then
    raise exception using errcode = 'PT404', message = 'Work order not found.';
  end if;
  if order_status = 'closed' then
    raise exception using errcode = 'PT409', message = 'The work order is already closed.';
  end if;
  if order_status is distinct from 'open' then
    raise exception using errcode = 'PT409', message = 'The work order is not open.';
  end if;

  if exists (
    select 1
    from public.work_order_time_entries as entry
    where entry.work_order_id = close_order_id
      and entry.clocked_out_at is null
  ) then
    raise exception using errcode = 'PT409', message = 'A volunteer is still clocked in. Clock out first.';
  end if;

  -- The newest report that has an after photo is the completion evidence for every linked task.
  select assignment.photo_path
    into resolution_photo
  from public.work_order_assignments as assignment
  where assignment.work_order_id = close_order_id
    and assignment.status = 'reported_done'
    and assignment.photo_path is not null
  order by assignment.reported_at desc nulls last, assignment.id desc
  limit 1;

  if resolution_photo is null then
    raise exception using errcode = 'PT400',
      message = 'A completion report with an after photo is needed before you close the order.';
  end if;

  if exists (
    select 1
    from public.site_conditions as linked_condition
    where linked_condition.work_order_id = close_order_id
      and not exists (
        select 1
        from public.work_order_assignments as assignment
        where assignment.work_order_id = close_order_id
          and assignment.status = 'reported_done'
          and linked_condition.id = any (assignment.completed_condition_ids)
      )
  ) then
    raise exception using errcode = 'PT400',
      message = 'Every linked task must be checked before you close the order.';
  end if;

  update public.work_orders
  set status = 'closed', closed_at = now()
  where id = close_order_id;

  update public.site_conditions
  set status = 'resolved',
      reviewed_by = actor_id,
      reviewed_at = now(),
      resolved_photo_path = resolution_photo
  where work_order_id = close_order_id;

  update public.work_order_assignments
  set status = 'confirmed',
      confirmed_at = now(),
      confirmed_by = actor_id
  where work_order_id = close_order_id
    and status = 'reported_done';
end;
$$;

revoke all on function public.close_work_order(bigint, uuid) from public, anon, authenticated;
grant execute on function public.close_work_order(bigint, uuid) to service_role;

notify pgrst, 'reload schema';
