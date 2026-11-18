-- A completed work order can be removed from the lists, but its recorded volunteer hours must
-- stay in the reports. A soft delete hides the order and keeps its time entries and history.
-- Apply only to the proof of concept database. Safe to run twice.

alter table public.work_orders add column if not exists deleted_at timestamptz;

create index if not exists work_orders_deleted_at_idx
  on public.work_orders (deleted_at) where deleted_at is not null;

notify pgrst, 'reload schema';
