import { BoundaryFileError, parseBoundaryFile, validateMultiPolygon } from '@/lib/poc/boundaryFile';

const ring = [[-113.5, 53.5], [-113.4, 53.5], [-113.4, 53.6], [-113.5, 53.5]];
const polygon = { type: 'Polygon', coordinates: [ring] };
const geojson = (o: unknown) => JSON.stringify(o);
const reason = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(BoundaryFileError);
    return (e as Error).message;
  }
  throw new Error('did not throw');
};

const kml = (coords: string) => `<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark><name>A</name>
<Polygon><outerBoundaryIs><LinearRing><coordinates>${coords}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`;

describe('boundary file parser', () => {
  it('(US 8.0.3) reads a GeoJSON Polygon into a MultiPolygon for the preview (AT1)', () => {
    expect(parseBoundaryFile('site.geojson', geojson(polygon))).toEqual({ type: 'MultiPolygon', coordinates: [[ring]] });
  });

  it('(US 8.0.3) merges every polygon of a FeatureCollection and ignores points (AT1)', () => {
    const fc = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: {}, geometry: polygon },
        { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: [[ring], [ring]] } },
        { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [-113.5, 53.5] } },
      ],
    };
    expect(parseBoundaryFile('x.json', geojson(fc)).coordinates).toHaveLength(3);
    expect(parseBoundaryFile('x.json', geojson({ type: 'Feature', properties: {}, geometry: polygon })).coordinates).toHaveLength(1);
  });

  it('(US 8.0.3) reads a KML polygon (AT1)', () => {
    const geometry = parseBoundaryFile('site.KML', kml('-113.5,53.5,0 -113.4,53.5,0 -113.4,53.6,0 -113.5,53.5,0'));
    expect(geometry.coordinates).toHaveLength(1);
    expect(geometry.coordinates[0][0][0]).toEqual([-113.5, 53.5]);
  });

  it.each([
    ['not valid JSON', 'site.geojson', '{nope', /not valid GeoJSON/],
    ['the wrong extension', 'site.txt', geojson(polygon), /Only \.geojson/],
    ['a KML that is not XML', 'site.kml', 'hello', /not a KML/],
    ['a KML of another kind', 'site.kml', '<gpx></gpx>', /not a KML/],
    ['no polygon (a point)', 'site.geojson', geojson({ type: 'Point', coordinates: [1, 2] }), /no polygon/],
    ['no polygon (a line)', 'site.json', geojson({ type: 'LineString', coordinates: [[1, 2], [3, 4]] }), /no polygon/],
    ['a KML with no polygon', 'site.kml', '<kml xmlns="http://www.opengis.net/kml/2.2"><Document/></kml>', /no polygon/],
    ['a longitude out of range', 'site.geojson', geojson({ type: 'Polygon', coordinates: [[[500000, 5], [500001, 5], [500001, 6], [500000, 5]]] }), /WGS84/],
    ['a latitude out of range', 'site.geojson', geojson({ type: 'Polygon', coordinates: [[[1, 95], [2, 95], [2, 96], [1, 95]]] }), /WGS84/],
    ['a ring with fewer than 4 points', 'site.geojson', geojson({ type: 'Polygon', coordinates: [[[1, 2], [3, 4], [1, 2]]] }), /at least 4/],
  ])('(US 8.0.3) refuses %s with a reason (AT3)', (_label, name, text, message) => {
    expect(reason(() => parseBoundaryFile(name, text))).toMatch(message);
  });

  it('(US 8.0.3) validateMultiPolygon rejects what the browser should never send (AT3)', () => {
    expect(validateMultiPolygon({ type: 'MultiPolygon', coordinates: [[ring]] }).coordinates).toHaveLength(1);
    for (const bad of [null, 'x', { type: 'Polygon', coordinates: [[ring]] }, { type: 'MultiPolygon' }, { type: 'MultiPolygon', coordinates: [] },
      { type: 'MultiPolygon', coordinates: [[]] }, { type: 'MultiPolygon', coordinates: [[[['a', 1], [1, 1], [1, 1], [1, 1]]]] },
      { type: 'MultiPolygon', coordinates: [[[[181, 1], [1, 1], [1, 1], [1, 1]]]] }]) {
      expect(reason(() => validateMultiPolygon(bad))).toBeTruthy();
    }
  });
});
