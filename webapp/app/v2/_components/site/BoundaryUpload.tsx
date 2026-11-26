'use client';

import { useId, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Upload } from 'lucide-react';
import { api } from '@/lib/api/v1/client';
import { BoundaryFileError, parseBoundaryFile, type BoundaryGeometry } from '@/lib/poc/boundaryFile';
import { invalidate, useApi } from '../../_lib/useApi';
import { btn, card } from '../flows/ui';

interface Picked {
  fileName: string;
  geometry: BoundaryGeometry;
}

const SIZE = 240;

/** A flat outline of the polygon (longitude scaled by cos(latitude)), enough to check it is the right shape. */
function outline(geometry: BoundaryGeometry): string[] {
  const points = geometry.coordinates.flat(2);
  const lons = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  const [minLon, maxLon, minLat, maxLat] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
  const k = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const width = Math.max((maxLon - minLon) * k, 1e-9);
  const height = Math.max(maxLat - minLat, 1e-9);
  const scale = (SIZE - 16) / Math.max(width, height);
  const x = (lon: number) => 8 + (lon - minLon) * k * scale;
  const y = (lat: number) => SIZE - 8 - (lat - minLat) * scale;
  return geometry.coordinates.flatMap((polygon) =>
    polygon.map((ring) => ring.map(([lon, lat], i) => `${i ? 'L' : 'M'}${x(lon).toFixed(1)} ${y(lat).toFixed(1)}`).join('') + 'Z')
  );
}

/**
 * US 8.0.3, admin only: pick a GeoJSON or KML file, see the polygon, then save it as the site's boundary.
 * The file is read in the browser; a refused file or Cancel changes nothing, so the old boundary stays.
 * The server checks the polygon again. A 403 from the list read hides the section for non-admins.
 */
export default function BoundaryUpload({ slug }: { slug: string }) {
  const me = useApi('me', api.me);
  const sites = useApi(me.data?.role === 'admin' ? 'org:sites:all' : null, () => api.orgSites());
  const inputId = useId();
  const picker = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (me.data?.role !== 'admin') return null;
  // The list holds only the sites an organization added. The server refuses a boundary for a
  // government site, so the control shows only for a site in the list.
  const orgSite = sites.data?.find((s) => s.slug === slug);
  if (!orgSite) return null;
  const hasBoundary = orgSite.hasBoundary;

  const reset = () => {
    setPicked(null);
    setRefusal(null);
    if (picker.current) picker.current.value = '';
  };

  const choose = async (file: File | undefined) => {
    setSaved(false);
    setRefusal(null);
    setPicked(null);
    if (!file) return;
    try {
      setPicked({ fileName: file.name, geometry: parseBoundaryFile(file.name, await file.text()) });
    } catch (e) {
      setRefusal(e instanceof BoundaryFileError ? e.message : 'The file could not be read.');
    }
  };

  const save = async () => {
    if (!picked) return;
    setSaving(true);
    setRefusal(null);
    try {
      await api.saveBoundary(slug, picked);
      setSaved(true);
      setPicked(null);
      invalidate('org:sites:');
      invalidate('boundaries'); // the map's outlines
      invalidate('sites'); // the site's centre and area
    } catch (e) {
      setRefusal(e instanceof Error ? e.message : 'The boundary was not saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby={`${inputId}-title`} className={`${card} p-4`}>
      <h3 id={`${inputId}-title`} className="text-[15px] font-bold">
        Site boundary
      </h3>
      <p className="mt-1 text-sm text-[var(--ink-2)]">
        {hasBoundary ? 'A boundary is saved. A new file replaces it.' : 'Upload a GeoJSON or KML polygon in WGS84 to show the site area on the map.'}
      </p>

      <label htmlFor={inputId} className={`${btn.secondary} file-picker mt-3 w-full cursor-pointer`}>
        <input
          ref={picker}
          id={inputId}
          type="file"
          accept=".geojson,.json,.kml"
          className="sr-only"
          aria-invalid={refusal ? true : undefined}
          aria-describedby={refusal ? `${inputId}-msg` : undefined}
          onChange={(e) => void choose(e.target.files?.[0])}
        />
        <Upload size={18} aria-hidden />
        Choose a .geojson, .json or .kml file
      </label>

      {refusal && (
        <p id={`${inputId}-msg`} role="alert" className="mt-3 flex items-start gap-1.5 text-sm font-semibold text-[var(--clay-ink)]">
          <AlertCircle size={16} aria-hidden className="mt-0.5 shrink-0" />
          {refusal} {hasBoundary ? 'The saved boundary was not changed.' : ''}
        </p>
      )}
      {saved && (
        <p role="status" className="mt-3 flex items-center gap-1.5 text-sm font-semibold">
          <CheckCircle2 size={16} aria-hidden className="text-[var(--st-recent-ink)]" />
          The boundary was saved.
        </p>
      )}

      {picked && (
        <div className="mt-3">
          <svg role="img" aria-label={`Preview of ${picked.fileName}`} viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto size-60 rounded-[var(--radius-m)] bg-[var(--bg-sunken)]">
            {outline(picked.geometry).map((d, i) => (
              <path key={i} d={d} fill="var(--accent)" fillOpacity={0.3} stroke="var(--accent)" strokeWidth={2} fillRule="evenodd" />
            ))}
          </svg>
          <p className="mt-2 text-sm text-[var(--ink-2)]">
            {picked.fileName} · {picked.geometry.coordinates.length} {picked.geometry.coordinates.length === 1 ? 'polygon' : 'polygons'}
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => void save()} disabled={saving} className={btn.primary}>
              {saving && <Loader2 size={18} aria-hidden className="animate-spin" />}
              Save boundary
            </button>
            <button type="button" onClick={reset} disabled={saving} className={btn.secondary}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
