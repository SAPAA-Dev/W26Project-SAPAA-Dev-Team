-- #636: the map reads each track as a stored line instead of downloading and parsing every GPX
-- file on each load. map_line holds the thinned track as [[longitude, latitude], ...], at most
-- 2,000 positions (thinMapTrack in webapp/lib/map/gpxTrack.ts). saveGpxTrack writes it with the
-- row. A row saved before this migration has null: the first map load reads its file once and
-- stores the line, so SQL does not have to parse GPX here.
-- Run in the Supabase dashboard for production and the PoC project. Safe to run twice.

alter table public.gpx_tracks
  add column if not exists map_line jsonb
    constraint gpx_tracks_map_line_is_array check (map_line is null or jsonb_typeof(map_line) = 'array');

comment on column public.gpx_tracks.map_line is
  'The thinned track for the map as [[longitude, latitude], ...]. Null until the server stores it.';

notify pgrst, 'reload schema';
