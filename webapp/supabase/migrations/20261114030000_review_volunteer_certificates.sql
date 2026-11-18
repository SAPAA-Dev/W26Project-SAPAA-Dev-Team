-- US 9.0.7. A human applies this after the certificate upload migration.
alter table public.volunteer_certificates
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewer_name text,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_notes text;

do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.volunteer_certificates'::regclass
    and conname = 'volunteer_certificates_review_check') then
    -- Older reviewed rows have no audit. Do not invent an actor or a review time for them.
    alter table public.volunteer_certificates add constraint volunteer_certificates_review_check check (
      (reviewed_by is null and reviewer_name is null and reviewed_at is null and review_notes is null)
      or (status in ('approved', 'rejected') and reviewer_name is not null
        and char_length(trim(reviewer_name)) > 0 and reviewed_at is not null and review_notes is not null
        and char_length(review_notes) <= 4000 and (status <> 'rejected' or char_length(trim(review_notes)) > 0))
    );
  end if;
end $$;

create or replace function public.check_certificate_expiry()
returns trigger language plpgsql set search_path = '' as $$
declare
  needs_expiry boolean;
begin
  select expiry_required into needs_expiry from public.certification_types
    where id = new.certification_type_id for share;
  -- A type can start requiring expiry after upload. Such proof must still be rejectable.
  if needs_expiry and new.expiry_date is null and new.status <> 'rejected' then
    raise exception using errcode = '23514', message = 'Expiry date is required. Approval is blocked.';
  end if;
  return new;
end;
$$;

create or replace function public.review_volunteer_certificate(p_certificate bigint, p_actor uuid, p_status text, p_notes text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  certificate public.volunteer_certificates;
  certificate_type public.certification_types;
  actor_name text;
begin
  if p_status is null or p_status not in ('approved', 'rejected') then
    raise exception 'Choose Approve or Reject.' using errcode = '22023';
  end if;
  if p_notes is null or char_length(trim(p_notes)) > 4000 then
    raise exception 'Enter review notes of at most 4000 characters.' using errcode = '22023';
  end if;
  if p_status = 'rejected' and trim(p_notes) = '' then
    raise exception 'Enter a reason for rejection.' using errcode = '22023';
  end if;
  select coalesce(nullif(trim(p.display_name), ''), u.email, u.id::text) into actor_name
    from auth.users u
    left join public.person_logins l on l.auth_user_id = u.id
    left join public.people p on p.id = l.person_id
    where u.id = p_actor and u.raw_app_meta_data ->> 'role' = 'admin'
      and u.raw_app_meta_data -> 'authenticated' = 'true'::jsonb;
  if not found then
    raise exception 'Only an approved admin can review a certificate.' using errcode = '42501';
  end if;
  select * into certificate from public.volunteer_certificates where id = p_certificate for update;
  if not found then
    raise exception 'Certificate not found.' using errcode = 'P0002';
  end if;
  select * into certificate_type from public.certification_types where id = certificate.certification_type_id for share;
  perform 1 from public.organization_admins where organization_id = certificate_type.organization_id
    and user_id = p_actor for share;
  if not found then
    raise exception 'You do not manage this organization.' using errcode = '42501';
  end if;
  if certificate.status <> 'pending' then
    raise exception 'This certificate has already been reviewed. Close this dialog and reload the certificates.' using errcode = '55000';
  end if;
  if p_status = 'approved' and certificate_type.expiry_required and certificate.expiry_date is null then
    raise exception 'Expiry date is required. Approval is blocked.' using errcode = '23514';
  end if;
  update public.volunteer_certificates set status = p_status, reviewed_by = p_actor,
    reviewer_name = actor_name, reviewed_at = now(), review_notes = trim(p_notes)
    where id = certificate.id returning * into certificate;
  return to_jsonb(certificate);
end;
$$;

revoke all on function public.review_volunteer_certificate(bigint, uuid, text, text) from public, anon, authenticated;
grant execute on function public.review_volunteer_certificate(bigint, uuid, text, text) to service_role;

notify pgrst, 'reload schema';
