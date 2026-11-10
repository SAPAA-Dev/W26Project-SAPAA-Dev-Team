-- #427: the access_requests insert policy checked the user, status, decision fields and terms
-- version, but not the email. A signed-in applicant could skip /api/access-request and insert a
-- row through PostgREST with any address, so an admin could approve the wrong person.
-- The policy now requires the row email to match the email in the caller's JWT. The normal route
-- writes the session email, so it still passes. A human runs this file in the Supabase dashboard.
-- Safe to run twice.

drop policy if exists "applicants create their own access request" on public.access_requests;

create policy "applicants create their own access request"
  on public.access_requests for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and lower(email) = lower((select auth.jwt()->>'email'))
    and status = 'pending'
    and decided_by is null
    and decided_at is null
    and terms_version = (
      select version from public.access_terms where is_active order by version desc limit 1
    )
  );

notify pgrst, 'reload schema';
