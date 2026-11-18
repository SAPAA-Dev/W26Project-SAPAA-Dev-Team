-- US 10.0.4 and US 11.0.4 prototype: who is assigned to a work order, who reported the work done,
-- and whether the order is open to every approved user or only to the assigned people.
-- Apply only to the proof of concept database. Every step is safe to run twice.

alter table public.work_orders add column if not exists audience text not null default 'everyone';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'work_orders_audience_check'
      and conrelid = 'public.work_orders'::regclass
  ) then
    alter table public.work_orders
      add constraint work_orders_audience_check check (audience in ('everyone', 'assigned'));
  end if;
end;
$$;

create table if not exists public.work_order_assignments (
  id bigint generated always as identity primary key,
  work_order_id bigint not null references public.work_orders (id) on delete cascade,
  person_id bigint not null references public.people (id) on delete cascade,
  assigned_by uuid references auth.users (id) on delete set null,
  assigned_at timestamptz not null default now(),
  status text not null default 'assigned',
  completed_condition_ids bigint[] not null default '{}',
  report_note text,
  -- Key in the site-condition-photos bucket: <user id>/<upload id>.<ext>.
  photo_path text,
  reported_at timestamptz,
  confirmed_at timestamptz,
  confirmed_by uuid references auth.users (id) on delete set null,
  unique (work_order_id, person_id),
  constraint work_order_assignments_status_check
    check (status in ('assigned', 'reported_done', 'confirmed')),
  constraint work_order_assignments_note_length_check
    check (report_note is null or char_length(report_note) <= 2000)
);

create index if not exists work_order_assignments_person_idx
  on public.work_order_assignments (person_id);
create index if not exists work_order_assignments_order_idx
  on public.work_order_assignments (work_order_id);

alter table public.work_order_assignments enable row level security;
revoke all on public.work_order_assignments from anon, authenticated, public;
grant select, insert, update, delete on public.work_order_assignments to service_role;
grant usage on sequence public.work_order_assignments_id_seq to service_role;
grant update (status, closed_at, audience) on public.work_orders to service_role;

notify pgrst, 'reload schema';
