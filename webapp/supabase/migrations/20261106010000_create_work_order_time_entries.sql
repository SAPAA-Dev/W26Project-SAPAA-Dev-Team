-- v4.0 proof of concept: US 11.0.3, clock in and out on a work order.
-- One row for each clock-in and clock-out. A user holds at most one open entry on one work order.
-- There is no role column, so two roles on a work party cannot make two entries. Every read and
-- write goes through /api/v1 with the service role after the caller check, so RLS is on with no
-- policies. A human runs this file by hand in the PoC Supabase project. Safe to run twice.

create table if not exists public.work_order_time_entries (
  id bigint generated always as identity primary key,
  work_order_id bigint not null references public.work_orders (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  clocked_in_at timestamptz not null default now(),
  clocked_out_at timestamptz,
  constraint work_order_time_entries_end_check
    check (clocked_out_at is null or clocked_out_at >= clocked_in_at)
);
create index if not exists work_order_time_entries_work_order_id_idx
  on public.work_order_time_entries (work_order_id);
create index if not exists work_order_time_entries_user_id_idx
  on public.work_order_time_entries (user_id);
create unique index if not exists work_order_time_entries_one_open_idx
  on public.work_order_time_entries (work_order_id, user_id)
  where clocked_out_at is null;
alter table public.work_order_time_entries enable row level security;

notify pgrst, 'reload schema';
