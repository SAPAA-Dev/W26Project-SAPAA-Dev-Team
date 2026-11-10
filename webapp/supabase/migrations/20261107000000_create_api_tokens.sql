-- v4.0 proof of concept: US 6.0.2, read SAPAA data through the API with a personal access token.
-- One row for each token an Admin creates. Only the sha256 hash of the token is stored, so the
-- token itself cannot be read again after it is shown once. A token is valid while revoked_at is
-- null and expires_at is in the future. Every read and write goes through /api/v1 with the
-- service role after the caller check, so RLS is on with no policies. A human runs this file by
-- hand in the PoC Supabase project. Safe to run twice.

create table if not exists public.api_tokens (
  id bigint generated always as identity primary key,
  name text not null
    constraint api_tokens_name_check check (char_length(name) between 1 and 100),
  token_hash text not null unique,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz
);
create index if not exists api_tokens_created_by_idx
  on public.api_tokens (created_by);
alter table public.api_tokens enable row level security;
revoke all on public.api_tokens from anon, authenticated;

notify pgrst, 'reload schema';
