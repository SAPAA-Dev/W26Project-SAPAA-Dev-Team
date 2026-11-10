import { DOMParser } from '@xmldom/xmldom';
import toGeoJSON from '@mapbox/togeojson';

/** US 8.0.3: the polygon of an uploaded boundary, in the shape protected_areas.geometry accepts. */
export interface BoundaryGeometry {
  type: 'MultiPolygon';
  coordinates: number[][][][];
}

/** The message is the reason shown to the person, so it is written for them. */
export class BoundaryFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BoundaryFileError';
  }
}

const isPoint = (p: unknown): p is number[] =>
  Array.isArray(p) && p.length >= 2 && typeof p[0] === 'number' && typeof p[1] === 'number' && Number.isFinite(p[0]) && Number.isFinite(p[1]);

/**
 * Checks a MultiPolygon the browser (or anyone calling the API) sent: every ring is an array of at least 4
 * [lon, lat] points inside WGS84, and there is at least one polygon. Returns it trimmed to lon/lat pairs.
 */
export function validateMultiPolygon(geometry: unknown): BoundaryGeometry {
  const g = geometry as { type?: unknown; coordinates?: unknown } | null;
  if (!g || typeof g !== 'object' || g.type !== 'MultiPolygon' || !Array.isArray(g.coordinates)) {
    throw new BoundaryFileError('The boundary must be a MultiPolygon.');
  }
  if (g.coordinates.length === 0) throw new BoundaryFileError('The file has no polygon.');
  const coordinates = g.coordinates.map((polygon: unknown) => {
    if (!Array.isArray(polygon) || polygon.length === 0) throw new BoundaryFileError('A polygon has no outer ring.');
    return polygon.map((ring: unknown) => {
      if (!Array.isArray(ring) || ring.length < 4) throw new BoundaryFileError('A polygon ring needs at least 4 points.');
      return ring.map((point: unknown) => {
        if (!isPoint(point)) throw new BoundaryFileError('A point is not a pair of numbers.');
        const [lon, lat] = point;
        if (lon < -180 || lon > 180 || lat < -90 || lat > 90) {
          throw new BoundaryFileError('The coordinates must be longitude and latitude in WGS84 (lon -180 to 180, lat -90 to 90).');
        }
        return [lon, lat];
      });
    });
  });
  return { type: 'MultiPolygon', coordinates };
}

/** Collects every Polygon and MultiPolygon in any GeoJSON object into one list of polygons. */
function collect(node: unknown, out: number[][][][]): void {
  const n = node as { type?: string; coordinates?: unknown; geometry?: unknown; features?: unknown; geometries?: unknown } | null;
  if (!n || typeof n !== 'object') return;
  switch (n.type) {
    case 'Polygon':
      if (Array.isArray(n.coordinates)) out.push(n.coordinates as number[][][]);
      break;
    case 'MultiPolygon':
      if (Array.isArray(n.coordinates)) out.push(...(n.coordinates as number[][][][]));
      break;
    case 'Feature':
      collect(n.geometry, out);
      break;
    case 'FeatureCollection':
      if (Array.isArray(n.features)) n.features.forEach((f) => collect(f, out));
      break;
    case 'GeometryCollection':
      if (Array.isArray(n.geometries)) n.geometries.forEach((g) => collect(g, out));
      break;
  }
}

function parseKml(text: string): unknown {
  const fatal: string[] = [];
  const doc = new DOMParser({
    errorHandler: (level: string, message: unknown) => {
      if (level === 'fatalError') fatal.push(String(message));
    },
  }).parseFromString(text, 'text/xml');
  if (fatal.length > 0 || !doc.documentElement || doc.documentElement.nodeName.toLowerCase() !== 'kml') {
    throw new BoundaryFileError('The file is not a KML document.');
  }
  return toGeoJSON.kml(doc);
}

/**
 * Reads a .geojson, .json or .kml file into one MultiPolygon (every polygon in the file is merged).
 * Throws BoundaryFileError with the reason when the file cannot be used.
 */
export function parseBoundaryFile(fileName: string, text: string): BoundaryGeometry {
  const ext = fileName.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  let parsed: unknown;
  if (ext === 'kml') {
    parsed = parseKml(text);
  } else if (ext === 'geojson' || ext === 'json') {
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new BoundaryFileError('The file is not valid GeoJSON (it could not be read as JSON).');
    }
  } else {
    throw new BoundaryFileError('Only .geojson, .json and .kml files are accepted.');
  }
  const polygons: number[][][][] = [];
  collect(parsed, polygons);
  if (polygons.length === 0) throw new BoundaryFileError('The file has no polygon. Points and lines cannot be a site boundary.');
  return validateMultiPolygon({ type: 'MultiPolygon', coordinates: polygons });
}
