-- POST /api/pdf checks approval, role and report ownership before the service-role insert.
-- A client must not set a job's status or S3 key. Only the service role writes job rows, so
-- clients also lose update and delete; this does not rely on production having no such policy.
-- A human applies this file in production.
revoke insert, update, delete on table public."S26_pdf_jobs" from public, anon, authenticated;

-- A table revoke does not remove separate column grants.
revoke insert (id, created_by, mode, request_payload, status, storage_path, error, created_at),
  update (id, created_by, mode, request_payload, status, storage_path, error, created_at)
  on table public."S26_pdf_jobs" from public, anon, authenticated;

drop policy if exists "Users can create their PDF jobs" on public."S26_pdf_jobs";

grant insert, update on table public."S26_pdf_jobs" to service_role;

notify pgrst, 'reload schema';
