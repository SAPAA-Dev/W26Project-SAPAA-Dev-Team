-- US 5.0.5 AT11: publish the client's confidentiality terms from issue #306 as version 2.
-- Version 1 keeps the SAPAA website wording. An applicant can already have accepted version 1,
-- so the trigger refuses a rewrite of that row and the new text gets a new version.
-- A human runs this file in the Supabase dashboard. A second run does nothing.
do $block$
declare
  client_term_one constant text :=
    'By accessing SIR-SAPAA, I acknowledge and agree that I may have access to confidential, private, or protected information within the SIR-SAPAA application. I will not disclose, share, or distribute any information obtained through SIR-SAPAA without prior written authorization from the Stewards of Alberta''s Protected Areas Association (SAPAA).';
  client_term_two constant text :=
    'I will use information contained within SIR-SAPAA only for purposes consistent with SAPAA''s mission and objectives. I will not use information obtained through SIR-SAPAA for commercial purposes or for activities that are inconsistent with, or detrimental to, the objectives of SAPAA.';
begin
  -- A later version already exists: keep whatever is active now.
  if exists (select 1 from public.access_terms where version = 2) then
    raise notice 'Access terms version 2 already exists. The client terms were not published.';
    return;
  end if;

  -- Only replace the seeded website wording. If an admin published different terms first, stop.
  if not exists (select 1 from public.access_terms where version = 1 and is_active) then
    raise notice 'Access terms version 1 is not active. The client terms were not published.';
    return;
  end if;

  update public.access_terms set is_active = false where version = 1;

  insert into public.access_terms (version, term_one, term_two, is_active)
  values (2, client_term_one, client_term_two, true);
end;
$block$;

notify pgrst, 'reload schema';
