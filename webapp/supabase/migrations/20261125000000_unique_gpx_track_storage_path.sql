-- #426 F51: a retried saveGpxTrack call could insert a second row for the same stored file.
-- One stored object is one track, so storage_path is made unique.
-- Rows that already repeat a path point at the same file, which the first folder of the path
-- ties to one uploader. The oldest row of each path is kept and the newer copies are deleted,
-- so the index can be created. No table references gpx_tracks, so nothing else changes.
-- Safe to run twice.

delete from public.gpx_tracks newer
using public.gpx_tracks older
where newer.storage_path = older.storage_path
  and newer.id > older.id;

create unique index if not exists gpx_tracks_storage_path_key
  on public.gpx_tracks (storage_path);
