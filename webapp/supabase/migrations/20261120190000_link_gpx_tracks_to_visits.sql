-- #334: tie each new GPX upload to the site visit (inspection report) it
-- records. A human runs this file by hand in the Supabase dashboard. Safe to
-- run twice. Existing rows keep form_response_id = null and show as
-- "No visit recorded". Deleting a report keeps its tracks and clears the link.

alter table public.gpx_tracks
  add column if not exists form_response_id bigint
    references public.form_responses (id) on delete set null;

create index if not exists gpx_tracks_form_response_id_idx
  on public.gpx_tracks (form_response_id);

-- The app inserts a track with the service role after saveGpxTrack checks the visit.
-- Drop the old authenticated insert policy so PostgREST cannot insert a track with
-- no visit or with another site's report. The select and delete policies stay.
drop policy if exists "Approved users insert their own gpx tracks" on public.gpx_tracks;

notify pgrst, 'reload schema';
