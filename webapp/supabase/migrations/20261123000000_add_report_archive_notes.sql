begin;

create table if not exists public.report_archive_notes (
  response_id bigint not null references public.form_responses(id) on delete cascade,
  archived_at timestamptz not null,
  reason text not null check (length(btrim(reason)) between 1 and 2000),
  author_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  primary key (response_id, archived_at)
);

alter table public.report_archive_notes enable row level security;
revoke all on table public.report_archive_notes from public, anon, authenticated;
grant select, insert on table public.report_archive_notes to service_role;

create or replace function public.archive_site_inspection_report(
  p_response_id bigint,
  p_reason text,
  p_archived_by uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  archive_result jsonb;
  author_name text;
  reason_text text := nullif(btrim(p_reason, E' \t\n\r\f' || chr(11)), '');
begin
  if p_response_id is null or p_response_id <= 0 then
    raise exception 'A valid report ID is required.' using errcode = '22023';
  end if;

  if length(p_reason) > 2000 then
    raise exception 'The archive reason must have 2000 characters or fewer.'
      using errcode = '22001';
  end if;

  select coalesce(nullif(btrim(person.display_name), ''), nullif(account.email, ''), account.id::text)
  into author_name
  from auth.users account
  left join public.person_logins login on login.auth_user_id = account.id
  left join public.people person on person.id = login.person_id
  where account.id = p_archived_by
    and account.raw_app_meta_data @> '{"role":"admin","authenticated":true}'::jsonb;

  if not found then
    raise exception 'Only approved admins can manage reports.' using errcode = '42501';
  end if;

  archive_result := public.archive_site_inspection_report(p_response_id);

  if reason_text is not null then
    insert into public.report_archive_notes (response_id, archived_at, reason, author_id, author_name)
    values (p_response_id, (archive_result ->> 'archivedAt')::timestamptz,
      reason_text, p_archived_by, author_name);
  end if;

  return archive_result;
end;
$$;

revoke all on function public.archive_site_inspection_report(bigint, text, uuid)
  from public, anon, authenticated;
grant execute on function public.archive_site_inspection_report(bigint, text, uuid)
  to service_role;

notify pgrst, 'reload schema';
commit;
