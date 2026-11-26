\set ON_ERROR_STOP on
begin;

do $fixture$
begin
  if inet_client_addr() is not null then
    raise exception 'Run this seed through the Unix socket of the disposable QA database container.';
  end if;
  if not exists (
    select 1 from auth.users
    where email = 'qa580-admin@example.test'
      and raw_app_meta_data @> '{"role":"admin","authenticated":true}'
  ) then
    raise exception 'Create the approved synthetic QA580 admin before running this seed.';
  end if;
end;
$fixture$;

with fixture_accounts (local_part, display_name, approved, rejected, created_at) as (
  values
    ('shared-a', 'QA Shared Person', true, false, '2001-01-01'::timestamptz),
    ('shared-b', 'QA Shared Alternate', true, false, '2001-01-02'::timestamptz),
    ('no-link', 'QA No Person Link', true, false, '2001-01-03'::timestamptz),
    ('pending', 'QA Pending', false, false, '2001-01-04'::timestamptz),
    ('rejected', 'QA Rejected', false, true, '2001-01-05'::timestamptz),
    ('later', 'QA Later Page', true, false, '2000-01-01'::timestamptz)
  union all
  select 'page-' || to_char(page_number, 'FM0000'), 'QA Paging Fixture', true, false,
    '2002-01-01'::timestamptz + make_interval(secs => page_number)
  from generate_series(1, 1001) as pages(page_number)
), named_accounts as (
  select 'qa580-' || local_part || '@example.test' as email, display_name, approved, rejected, created_at
  from fixture_accounts
)
insert into auth.users (
  id, instance_id, email, aud, role, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, email_confirmed_at, encrypted_password,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select md5(email)::uuid,
  (select instance_id from auth.users where email = 'qa580-admin@example.test'),
  email, 'authenticated', 'authenticated',
  jsonb_build_object('role', 'steward', 'authenticated', approved, 'access_rejected', rejected),
  jsonb_build_object('full_name', display_name), created_at, created_at, created_at,
  '', '', '', '', ''
from named_accounts
on conflict (id) do nothing;

update public.person_logins
set person_id = (
  select person_id from public.person_logins
  where auth_user_id = md5('qa580-shared-a@example.test')::uuid
)
where auth_user_id = md5('qa580-shared-b@example.test')::uuid;

delete from public.person_logins
where auth_user_id = md5('qa580-no-link@example.test')::uuid;

select account.email, person.id as person_id, person.member_no
from auth.users as account
left join public.person_logins as login on login.auth_user_id = account.id
left join public.people as person on person.id = login.person_id
where account.email like 'qa580-%@example.test'
  and account.email not like 'qa580-page-%@example.test'
order by account.email;

select count(*) as paging_account_count
from auth.users
where email like 'qa580-page-%@example.test';

commit;
