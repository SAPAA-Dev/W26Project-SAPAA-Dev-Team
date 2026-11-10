-- US 5.0.9: RLS limits rows to the applicant. Column grants also keep review details private.
revoke select on table public.access_requests from authenticated;

-- The existing submit route returns id, status and created_at, and filters on user_id.
grant select (id, user_id, status, created_at) on table public.access_requests to authenticated;

notify pgrst, 'reload schema';
