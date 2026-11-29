'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Map as MapLibreMap, PointLike } from 'maplibre-gl';
import { Trash2, X } from 'lucide-react';
import {
  MAX_OFFLINE_ZOOM,
  MAX_TILES_PER_DOWNLOAD,
  MIN_OFFLINE_ZOOM,
  OfflineArea,
  countTiles,
  estimateBytes,
} from '@/lib/map/offline/tileMath';
import {
  DownloadAbortedError,
  DownloadProgress,
  SavedRegion,
  downloadArea,
  removeRegion,
} from '@/lib/map/offline/tileCache';

export interface OfflineSavePanelProps {
  map: MapLibreMap;
  styleUrl: string;
  savedRegions: SavedRegion[];
  onSaved: (region: SavedRegion) => void;
  onRegionRemoved: (id: string) => void;
  onClose: () => void;
}

interface AreaBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

type PanelStatus = 'ready' | 'downloading' | 'success';

const OFFLINE_MESSAGE = 'Go online to download tiles.';
const ZERO_TILES_MESSAGE = 'No tiles in this area.';
const OPEN_AREA_ERROR = 'Could not open this saved area. Try again or download the area again when online.';

const ZOOM_OPTIONS = Array.from(
  { length: MAX_OFFLINE_ZOOM - MIN_OFFLINE_ZOOM + 1 },
  (_, index) => MIN_OFFLINE_ZOOM + index
);

function clampZoom(value: number): number {
  return Math.min(MAX_OFFLINE_ZOOM, Math.max(MIN_OFFLINE_ZOOM, value));
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatSavedDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export default function OfflineSavePanel({
  map,
  styleUrl,
  savedRegions,
  onSaved,
  onRegionRemoved,
  onClose,
}: OfflineSavePanelProps) {
  const rectangleRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const savedAreaId = useId();

  const [zoomMin, setZoomMin] = useState(() => clampZoom(Math.floor(map.getZoom()) - 2));
  const [zoomMax, setZoomMax] = useState(() => clampZoom(Math.floor(map.getZoom()) + 2));
  const [bounds, setBounds] = useState<AreaBounds | null>(null);
  const [status, setStatus] = useState<PanelStatus>('ready');
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedTileCount, setSavedTileCount] = useState(0);
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  const recomputeBounds = useCallback(() => {
    const rectangle = rectangleRef.current;
    if (rectangle === null) return;
    const rect = rectangle.getBoundingClientRect();
    const container = map.getContainer().getBoundingClientRect();

    // A rectangle with no size, as in a hidden view, has no usable corners.
    if (rect.width === 0 || rect.height === 0) {
      setBounds(null);
      return;
    }

    const corners = [
      { x: rect.left - container.left, y: rect.top - container.top },
      { x: rect.right - container.left, y: rect.top - container.top },
      { x: rect.left - container.left, y: rect.bottom - container.top },
      { x: rect.right - container.left, y: rect.bottom - container.top },
    // maplibre accepts an { x, y } object at run time, but its PointLike type
    // only names Point and a tuple.
    ].map((point) => map.unproject(point as unknown as PointLike));

    const longitudes = corners.map((corner) => corner.lng);
    const latitudes = corners.map((corner) => corner.lat);
    setBounds({
      west: Math.min(...longitudes),
      south: Math.min(...latitudes),
      east: Math.max(...longitudes),
      north: Math.max(...latitudes),
    });
  }, [map]);

  useEffect(() => {
    recomputeBounds();
    map.on('moveend', recomputeBounds);
    return () => {
      map.off('moveend', recomputeBounds);
    };
  }, [map, recomputeBounds]);

  // A download that outlives the panel would keep fetching and then record a
  // region the user never confirmed, so unmounting aborts it.
  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  const area: OfflineArea | null = useMemo(
    () => (bounds === null ? null : { ...bounds, zoomMin, zoomMax }),
    [bounds, zoomMin, zoomMax]
  );
  const tileCount = useMemo(() => (area === null ? 0 : countTiles(area)), [area]);
  const bytes = useMemo(() => (area === null ? 0 : estimateBytes(area)), [area]);

  const handleZoomMinChange = (value: number) => {
    const next = clampZoom(value);
    setZoomMin(next);
    setZoomMax((current) => Math.max(next, current));
  };

  const handleZoomMaxChange = (value: number) => {
    const next = clampZoom(value);
    setZoomMax(next);
    setZoomMin((current) => Math.min(next, current));
  };

  const handleSave = async () => {
    if (area === null) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('downloading');
    setProgress(null);
    setError(null);
    try {
      const result = await downloadArea({
        area,
        styleUrl,
        signal: controller.signal,
        onProgress: (value) => setProgress(value),
      });
      onSaved(result.region);
      setSavedTileCount(result.region.tileCount);
      setStatus('success');
    } catch (caught) {
      // An abort is a user action, not a failure, so the panel returns silently.
      if (!(caught instanceof DownloadAbortedError)) {
        setError(caught instanceof Error ? caught.message : String(caught));
      }
      setStatus('ready');
    } finally {
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleClose = () => {
    abortRef.current?.abort();
    onClose();
  };

  const handleOpen = (region: SavedRegion) => {
    const { west, south, east, north } = region.bounds;
    const { zoomMin, zoomMax } = region;
    const validZoomRange = zoomMin >= MIN_OFFLINE_ZOOM && zoomMin <= zoomMax && zoomMax <= MAX_OFFLINE_ZOOM;

    try {
      const camera = map.cameraForBounds([[west, south], [east, north]]);
      if (!validZoomRange || camera?.zoom === undefined || !Number.isFinite(camera.zoom)) {
        setError(OPEN_AREA_ERROR);
        return;
      }
      map.jumpTo({ ...camera, zoom: Math.min(zoomMax, Math.max(zoomMin, camera.zoom)) });
      setError(null);
    } catch {
      setError(OPEN_AREA_ERROR);
    }
  };

  const handleRemove = async (id: string) => {
    await removeRegion(id);
    onRegionRemoved(id);
  };

  let saveMessage: string | null = null;
  let saveDisabled = false;
  if (!online) {
    saveDisabled = true;
    saveMessage = OFFLINE_MESSAGE;
  } else if (tileCount === 0) {
    saveDisabled = true;
    saveMessage = ZERO_TILES_MESSAGE;
  } else if (tileCount > MAX_TILES_PER_DOWNLOAD) {
    saveDisabled = true;
    saveMessage = `Too many tiles: ${tileCount}. Zoom in or narrow the zoom band.`;
  }

  const downloading = status === 'downloading';
  const progressPercent =
    progress !== null && progress.total > 0
      ? Math.min(100, Math.round((progress.done / progress.total) * 100))
      : 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <div
        ref={rectangleRef}
        className="pointer-events-none absolute left-[14%] top-[14%] h-[72%] w-[72%] border-2 border-dashed border-brand-primary"
      >
        <span className="absolute -top-3 left-3 rounded-full bg-brand-primary px-2.5 py-0.5 text-xs font-medium text-page-cream">
          Saved area
        </span>
      </div>

      <div className="absolute left-0 right-0 top-[calc(86%+0.5rem)] flex justify-center">
        {bounds === null ? (
          <span className="rounded-full border border-border-soft bg-white/95 px-3 py-1 text-xs text-text-muted shadow-sm">
            Pan or zoom the map to set the area.
          </span>
        ) : (
          <span className="rounded-full border border-border-soft bg-white/95 px-3 py-1 text-xs text-brand-deep shadow-sm">
            <span>{tileCount} tiles</span>
            <span className="mx-1.5 text-text-muted">·</span>
            <span>{formatBytes(bytes)}</span>
          </span>
        )}
      </div>

      <section className="pointer-events-auto absolute right-4 top-4 max-h-[calc(100%_-_2rem)] w-80 max-w-[calc(100%_-_2rem)] overflow-y-auto rounded-xl border border-border-soft bg-white/95 p-4 shadow-lg">
        <header className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-brand-deep">Save map area</h3>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close panel"
            className="rounded p-1 text-text-muted hover:bg-border-soft hover:text-brand-deep"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="mt-3 flex items-center gap-2">
          <label htmlFor="offline-zoom-min" className="text-xs font-medium text-text-muted">
            From zoom
          </label>
          <select
            id="offline-zoom-min"
            value={zoomMin}
            disabled={downloading}
            onChange={(event) => handleZoomMinChange(Number(event.target.value))}
            className="rounded-lg border border-border-soft bg-page-cream px-2 py-1 text-xs text-brand-deep"
          >
            {ZOOM_OPTIONS.map((zoom) => (
              <option key={zoom} value={zoom}>
                z{zoom}
              </option>
            ))}
          </select>
          <label htmlFor="offline-zoom-max" className="text-xs font-medium text-text-muted">
            To zoom
          </label>
          <select
            id="offline-zoom-max"
            value={zoomMax}
            disabled={downloading}
            onChange={(event) => handleZoomMaxChange(Number(event.target.value))}
            className="rounded-lg border border-border-soft bg-page-cream px-2 py-1 text-xs text-brand-deep"
          >
            {ZOOM_OPTIONS.map((zoom) => (
              <option key={zoom} value={zoom}>
                z{zoom}
              </option>
            ))}
          </select>
        </div>

        {status === 'ready' && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saveDisabled}
              className="w-full rounded-lg bg-brand-primary px-3 py-2 text-sm font-semibold text-page-cream disabled:cursor-not-allowed disabled:opacity-60"
            >
              Save area
            </button>
            {saveMessage !== null && <p className="mt-2 text-xs text-text-muted">{saveMessage}</p>}
          </div>
        )}

        {downloading && (
          <div className="mt-3">
            {progress !== null ? (
              <>
                <div className="h-2 w-full rounded-full bg-border-soft">
                  <div
                    className="h-2 rounded-full bg-brand-primary"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-brand-deep">
                  {`${progress.phase}: ${progress.done}/${progress.total}`}
                </p>
                {progress.failed > 0 && (
                  <p className="text-xs text-text-muted">{`${progress.failed} failed`}</p>
                )}
              </>
            ) : (
              <p className="text-xs text-brand-deep">Starting download.</p>
            )}
            <button
              type="button"
              onClick={handleCancel}
              className="mt-2 w-full rounded-lg border border-brand-primary px-3 py-2 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
          </div>
        )}

        {status === 'success' && (
          <div className="mt-3">
            <p role="status" className="rounded-lg bg-border-soft px-3 py-2 text-xs font-medium text-brand-deep">
              {`Saved ${savedTileCount} tiles. Keep this map open when you go offline.`}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-2 w-full rounded-lg border border-brand-primary px-3 py-2 text-sm font-semibold text-brand-primary"
            >
              Close
            </button>
          </div>
        )}

        {error !== null && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-page-cream px-3 py-2 text-xs text-brand-deep"
          >
            {error}
          </p>
        )}

        {savedRegions.length > 0 && (
          <div className="mt-4">
            <h4 className="text-xs font-bold uppercase tracking-wide text-text-muted">
              Saved areas
            </h4>
            <ul className="mt-2 space-y-1.5">
              {savedRegions.map((region) => (
                <li
                  key={region.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg bg-page-cream px-3 py-2"
                >
                  <div id={`${savedAreaId}-${region.id}`} className="flex-1">
                    <p className="text-xs font-medium text-brand-deep">
                      {`z${region.zoomMin} to z${region.zoomMax}`}
                    </p>
                    <p className="text-xs text-text-muted">
                      {`${region.tileCount} tiles · ${formatSavedDate(region.savedAt)}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-describedby={`${savedAreaId}-${region.id}`}
                    disabled={downloading}
                    onClick={() => handleOpen(region)}
                    className="min-h-11 shrink-0 rounded-lg border border-brand-primary px-2 text-xs font-semibold text-brand-primary hover:bg-border-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:opacity-50"
                  >
                    Open saved area
                  </button>
                  <button
                    type="button"
                    aria-label="Delete saved area"
                    aria-describedby={`${savedAreaId}-${region.id}`}
                    disabled={downloading}
                    onClick={() => void handleRemove(region.id)}
                    className="rounded p-1 text-text-muted hover:bg-border-soft hover:text-brand-deep disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
