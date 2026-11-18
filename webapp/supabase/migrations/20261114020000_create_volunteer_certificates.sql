-- US 9.0.6. A human applies this in the PoC project after the certification type migration.
-- No client policies are added: the server checks the owner or admin before each read or write.

create table if not exists public.volunteer_certificates (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id),
  certification_type_id bigint not null references public.certification_types(id),
  issuer text not null check (char_length(trim(issuer)) between 1 and 200),
  issue_date date not null,
  expiry_date date,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  original_file_name text not null
    check (char_length(original_file_name) between 1 and 200),
  storage_path text not null unique,
  content_type text not null
    check (content_type in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
  file_size bigint not null check (file_size between 1 and 15728640),
  created_at timestamptz not null default now(),
  check (expiry_date is null or expiry_date >= issue_date)
);

create index if not exists volunteer_certificates_user_id_idx
  on public.volunteer_certificates (user_id, id desc);

alter table public.volunteer_certificates enable row level security;
revoke all on public.volunteer_certificates from anon, authenticated;
grant select, insert on public.volunteer_certificates to service_role;
revoke all on sequence public.volunteer_certificates_id_seq from anon, authenticated;
grant usage, select on sequence public.volunteer_certificates_id_seq to service_role;

create or replace function public.check_certificate_expiry()
returns trigger language plpgsql set search_path = '' as $$
declare
  needs_expiry boolean;
begin
  -- The lock prevents a type edit between the check and the insert.
  select expiry_required into needs_expiry
    from public.certification_types
    where id = new.certification_type_id for share;
  if needs_expiry and new.expiry_date is null then
    raise exception using errcode = '23514',
      message = 'This certificate type requires an expiry date.';
  end if;
  return new;
end;
$$;

revoke all on function public.check_certificate_expiry() from public, anon, authenticated;
grant execute on function public.check_certificate_expiry() to service_role;
drop trigger if exists volunteer_certificates_expiry_check on public.volunteer_certificates;
create trigger volunteer_certificates_expiry_check
  before insert or update on public.volunteer_certificates
  for each row execute function public.check_certificate_expiry();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('volunteer-certificates', 'volunteer-certificates', false, 15728640,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

notify pgrst, 'reload schema';
