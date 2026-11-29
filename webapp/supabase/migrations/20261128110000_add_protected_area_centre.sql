-- #602 (F39): the sites list reads the centre of each boundary instead of the full geometry.
-- The centre is the middle of the bounding box of every position in the MultiPolygon, the same
-- box as boundaryBounds() in webapp/lib/map/boundaries.ts. Stored generated columns keep it equal
-- to the geometry after every import, upload or edit, with no app code to remember. Adding them
-- fills every existing row. Run in the Supabase dashboard for production and the PoC project.
-- Safe to run twice.

create or replace function public.geojson_bounds_centre(geometry jsonb, axis integer)
returns double precision
language sql
immutable
parallel safe
set search_path = ''
as $$
  -- GeoJSON positions are [longitude, latitude]: axis 0 is the longitude, axis 1 the latitude.
  -- A geometry with no usable position gives null.
  select (min((points.point_value ->> axis)::double precision)
        + max((points.point_value ->> axis)::double precision)) / 2
  from jsonb_array_elements(
    case when jsonb_typeof(geometry -> 'coordinates') = 'array' then geometry -> 'coordinates' else '[]'::jsonb end
  ) as polygons(polygon_value)
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(polygons.polygon_value) = 'array' then polygons.polygon_value else '[]'::jsonb end
  ) as rings(ring_value)
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(rings.ring_value) = 'array' then rings.ring_value else '[]'::jsonb end
  ) as points(point_value)
  where jsonb_typeof(points.point_value -> 0) = 'number'
    and jsonb_typeof(points.point_value -> 1) = 'number'
$$;

-- The default execute grant stays: every role that may write protected_areas evaluates the
-- generated columns, and the function only reads its argument.

alter table public.protected_areas
  add column if not exists centre_longitude double precision
    generated always as (public.geojson_bounds_centre(geometry, 0)) stored,
  add column if not exists centre_latitude double precision
    generated always as (public.geojson_bounds_centre(geometry, 1)) stored;

comment on column public.protected_areas.centre_longitude is
  'Longitude of the centre of the geometry bounding box. Generated from geometry. Null when it has no position.';
comment on column public.protected_areas.centre_latitude is
  'Latitude of the centre of the geometry bounding box. Generated from geometry. Null when it has no position.';

notify pgrst, 'reload schema';
