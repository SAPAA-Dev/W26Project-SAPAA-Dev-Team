/** @jest-environment node */
// #602 (F39): the generated centre columns of protected_areas give the same centre as the map's
// boundaryBounds(). Runs on the local database inside a transaction that rolls back.
// Skipped unless SUPABASE_LOCAL_URL is set.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { boundaryBounds, type GeoJsonMultiPolygon } from '@/lib/map/boundaries';

const describeLocal = process.env.SUPABASE_LOCAL_URL ? describe : describe.skip;
const migration = `\\i '${path.join(__dirname, '../../supabase/migrations', '20261128110000_add_protected_area_centre.sql')}'`;

const twoParts: GeoJsonMultiPolygon = {
  type: 'MultiPolygon',
  coordinates: [
    [[[-113.51234567, 53.1], [-113.1, 53.1], [-113.1, 53.70000049], [-113.51234567, 53.1]]],
    [[[-114.00001, 52.9], [-113.8, 52.9], [-113.8, 53], [-114.00001, 52.9]], [[-113.9, 52.95], [-113.85, 52.95], [-113.9, 52.97], [-113.9, 52.95]]],
  ],
};
const moved: GeoJsonMultiPolygon = { type: 'MultiPolygon', coordinates: [[[[-110, 50], [-109, 50], [-109, 51], [-110, 50]]]] };

function runSql(sql: string) {
  const database = new URL(process.env.SUPABASE_LOCAL_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres');
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(database.hostname)) throw new Error('Use a loopback database URL.');
  const result = spawnSync('psql', [database.href, '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'], {
    input: `begin;\n${migration}\n${sql}\nrollback;\n`, encoding: 'utf8',
  });
  if (result.error) throw result.error;
  expect(result.stderr).not.toContain('ERROR');
  expect(result.status).toBe(0);
  return result.stdout.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line));
}

const centreOf = (geometry: GeoJsonMultiPolygon) => {
  const bounds = boundaryBounds(geometry)!;
  return [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2];
};
const centres = `select jsonb_agg(jsonb_build_array(centre_longitude, centre_latitude) order by fid)
  from public.protected_areas where folder = '602 test';`;

describeLocal('protected area centre (#602)', () => {
  it('(#602) stores the centre the map computes, and follows a geometry edit', () => {
    const [inserted, updated] = runSql(`
      insert into public.protected_areas (name, area_type, folder, fid, geometry) values
        ('602 two parts', 'NA', '602 test', 1, '${JSON.stringify(twoParts)}'),
        ('602 empty', 'NA', '602 test', 2, '{"type":"MultiPolygon","coordinates":[]}');
      ${centres}
      update public.protected_areas set geometry = '${JSON.stringify(moved)}' where folder = '602 test' and fid = 1;
      ${centres}`);
    expect(inserted).toEqual([centreOf(twoParts), [null, null]]);
    expect(updated[0]).toEqual(centreOf(moved));
  });

  it('(#602) refuses a direct write to the generated centre', () => {
    const database = new URL(process.env.SUPABASE_LOCAL_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres');
    const result = spawnSync('psql', [database.href, '-X', '-q', '-v', 'ON_ERROR_STOP=1'], {
      input: `begin;\n${migration}\ninsert into public.protected_areas (name, area_type, folder, fid, geometry, centre_longitude)
        values ('602 bad', 'NA', '602 test', 3, '${JSON.stringify(moved)}', 1);\nrollback;\n`,
      encoding: 'utf8',
    });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('centre_longitude');
  });
});
