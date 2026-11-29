-- #621: the report search sent every matching login id, credited report id and site id in the
-- PostgREST URL. A short search term made the URL longer than the gateway limit (414).
-- These two computed relationships let PostgREST match the names and the site in SQL, so the
-- request carries only the search text.
-- Caller: filteredReports in webapp/lib/api/v1/server/reportList.ts, with the service role, as the
-- embeds `search_people:report_people()`, `filter_people:report_people()` and
-- `search_site:report_site()` of form_responses. Run after 20261108000000_person_identity.sql and
-- 20261108000100_person_profile.sql, before the code that uses the embeds is deployed.
-- A human runs this file in the Supabase dashboard. Safe to run twice.

-- The people linked to a report: the person of the login that owns it, and the person who has
-- the report credit (#504). `in (... union all ...)` uses the two unique keys; `or exists` over
-- people would check every person for every report.
create or replace function public.report_people(public.form_responses)
returns setof public.people
language sql
stable
security invoker
set search_path = ''
as $$
  select person.*
  from public.people person
  where person.id in (
    select login.person_id from public.person_logins login where login.auth_user_id = $1.user_id
    union all
    select credit.person_id from public.person_report_credits credit where credit.response_id = $1.id
  );
$$;

-- The site of a report, under a name that is not `sites_pa`. PostgREST applies a `sites_pa.*`
-- filter to the first embed whose name or alias is `sites_pa`, so a second `sites_pa` embed took
-- the site visibility filters from the inner embed (QA S5-PM-40).
create or replace function public.report_site(public.form_responses)
returns setof public.sites_pa
language sql
stable
security invoker
set search_path = ''
rows 1
as $$
  select site.* from public.sites_pa site where site.id = $1.site_id;
$$;

revoke all on function public.report_people(public.form_responses) from public, anon, authenticated;
revoke all on function public.report_site(public.form_responses) from public, anon, authenticated;
grant execute on function public.report_people(public.form_responses) to service_role;
grant execute on function public.report_site(public.form_responses) to service_role;

notify pgrst, 'reload schema';
