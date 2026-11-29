'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Camera, LocateFixed, MapPinPlus } from 'lucide-react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { api } from '@/lib/api/v1/client';
import type { ConditionCategory, ConditionSeverity, SiteCondition } from '@/lib/api/v1/types';
import { formatDate } from '@/lib/dates';
import { invalidate, useApi } from '../../_lib/useApi';
import { C, STYLE_URL } from '../map/mapStyle';
import { btn, card, Field, fieldAria, inputCls, SectionTitle, Sheet } from '../flows/ui';

export const CATEGORY_LABEL: Record<ConditionCategory, string> = {
  fallen_tree: 'Fallen tree',
  missing_sign: 'Missing sign',
  damaged_asset: 'Damaged asset',
  flooding: 'Flooding',
  trail_erosion: 'Trail erosion',
  litter: 'Litter',
  suspicious_activity: 'Suspicious activity',
  other: 'Other',
};
const SEVERITIES: ConditionSeverity[] = ['low', 'medium', 'high'];
const PHOTO_FAILED = 'The photo did not save. Try again, or remove the photo to send the report without it.';

// No basemap (no key, or no signal in the field): the pins still draw on plain ground.
const PLAIN_STYLE = { version: 8 as const, sources: {}, layers: [{ id: 'background', type: 'background' as const, paint: { 'background-color': C.land } }] };

const when = (iso: string) => formatDate(iso, 'medium', { includeTime: true });
const pinLabel = (c: SiteCondition) => `${CATEGORY_LABEL[c.category]} pin, ${when(c.observedAt)}`;
const conditionRowId = (id: number) => `site-condition-${id}`;

/** One marker per condition, so two reports at one visit show as two pins (US 10.0.2). */
function ConditionsMap({ conditions }: { conditions: SiteCondition[] }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!box.current || !conditions.length) return;
    let cancelled = false;
    let remove = () => {};
    void (async () => {
      try {
        const [{ Map, Marker, LngLatBounds }] = await Promise.all([
          import('maplibre-gl'),
          import('@/components/map/enableMapLibreWorker'),
        ]);
        if (cancelled || !box.current) return;
        const first = conditions[0];
        const map = new Map({ container: box.current, style: STYLE_URL ?? PLAIN_STYLE, center: [first.longitude, first.latitude], zoom: 15 });
        remove = () => map.remove();
        const bounds = new LngLatBounds();
        for (const c of conditions) {
          const el = document.createElement('button');
          el.type = 'button';
          el.setAttribute('aria-label', pinLabel(c));
          el.setAttribute('aria-controls', conditionRowId(c.id));
          el.addEventListener('click', () => document.getElementById(conditionRowId(c.id))?.focus());
          el.className = `size-5 cursor-pointer rounded-full border-2 border-white shadow ${c.severity === 'high' ? 'bg-[var(--clay)]' : 'bg-[var(--accent)]'}`;
          new Marker({ element: el }).setLngLat([c.longitude, c.latitude]).addTo(map);
          bounds.extend([c.longitude, c.latitude]);
        }
        if (conditions.length > 1) map.fitBounds(bounds, { padding: 48, maxZoom: 17, duration: 0 });
      } catch (e) {
        console.error('[conditions] the map did not load', e);
      }
    })();
    return () => {
      cancelled = true;
      remove();
    };
  }, [conditions]);
  return <div ref={box} role="group" aria-label="Map of reported conditions" className="h-56 w-full overflow-hidden rounded-[var(--radius-m)]" />;
}

const EMPTY = { category: '', description: '', severity: '', assetId: '', order: '', lat: '', lng: '', name: '', phone: '' };

/** Report a condition with a pin and a photo, and the site's reports on a map (US 10.0.2). Any approved account may report. */
export default function SiteConditions({ slug }: { slug: string }) {
  const conditions = useApi(`site-conditions:${slug}`, () => api.siteConditions(slug));
  const [open, setOpen] = useState(false);
  const assets = useApi(open ? `site-assets:${slug}` : null, () => api.siteAssets(slug));
  const me = useApi('me', api.me);
  const [form, setForm] = useState(EMPTY);
  const [photo, setPhoto] = useState<File | null>(null);
  const [errors, setErrors] = useState<{ category?: string; pin?: string }>({});
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [locating, setLocating] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const set = (patch: Partial<typeof EMPTY>) => setForm((f) => ({ ...f, ...patch }));
  const pinAria = {
    'aria-invalid': errors.pin ? true : undefined,
    'aria-describedby': errors.pin ? 'cond-pin-error' : undefined,
  };
  const name = form.name || me.data?.person?.name || '';
  const list = conditions.data ?? [];

  const locate = () => {
    if (!navigator.geolocation) return setLocating('This device cannot share its location. Enter the pin by hand.');
    setLocating('Finding your location');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        set({ lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6) });
        setLocating(null);
      },
      () => setLocating('Your location was not shared. Enter the pin by hand.'),
      { enableHighAccuracy: true, timeout: 15_000 }
    );
  };

  const close = () => {
    if (!busy) setOpen(false);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const latitude = form.lat.trim() === '' ? NaN : Number(form.lat);
    const longitude = form.lng.trim() === '' ? NaN : Number(form.lng);
    const next: typeof errors = {};
    if (!form.category) next.category = 'Choose what the problem is.';
    if (!(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180)) next.pin = 'Use your location, or enter a latitude and longitude.';
    setErrors(next);
    setPhotoError(null);
    setSubmitError(null);
    if (next.category || next.pin) return;

    setBusy(true);
    let photoPath: string | null = null;
    if (photo) {
      try {
        photoPath = await api.uploadConditionPhoto(slug, photo);
      } catch {
        // Nothing is saved: the report is sent only with a photo that is in the bucket (AT3).
        setPhotoError(PHOTO_FAILED);
        setBusy(false);
        return;
      }
    }
    try {
      await api.reportCondition(slug, {
        category: form.category as ConditionCategory,
        description: form.description.trim(),
        severity: (form.severity || null) as ConditionSeverity | null,
        latitude,
        longitude,
        assetId: form.assetId ? Number(form.assetId) : null,
        inspectionOrderId: form.order ? Number(form.order) : null,
        photoPath,
        reporterName: name.trim(),
        reporterPhone: form.phone.trim(),
      });
      invalidate(`site-conditions:${slug}`);
      setForm({ ...EMPTY, name: form.name, phone: form.phone });
      setPhoto(null);
      setSaved(true);
      setOpen(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'The report did not save.');
    }
    setBusy(false);
  };

  return (
    <section aria-labelledby="conditions-title" className="px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle id="conditions-title">Site conditions</SectionTitle>
        <button type="button" className={btn.primary} aria-haspopup="dialog" onClick={() => { setSaved(false); setOpen(true); }}>
          <MapPinPlus size={18} aria-hidden /> Report a condition
        </button>
      </div>
      {saved && <p role="status" className="mt-3 text-sm font-semibold text-[var(--st-recent-ink)]">Your report was saved.</p>}

      {conditions.error ? (
        <p className="mt-3 text-sm text-[var(--clay-ink)]">The reports did not load.</p>
      ) : list.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--ink-2)]">{conditions.data ? 'No conditions reported yet.' : 'Loading'}</p>
      ) : (
        <>
          <div className="mt-3"><ConditionsMap conditions={list} /></div>
          <ul className={`${card} mt-3 divide-y divide-[var(--line)]`}>
            {list.map((c) => (
              <li
                key={c.id}
                id={conditionRowId(c.id)}
                aria-labelledby={`${conditionRowId(c.id)}-title`}
                tabIndex={-1}
                className="flex items-center gap-3 p-3"
              >
                {c.photoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed URL, not a build-time asset
                  <img src={c.photoUrl} alt={`Photo of ${CATEGORY_LABEL[c.category].toLowerCase()}`} className="size-14 shrink-0 rounded-[var(--radius-m)] object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  <p id={`${conditionRowId(c.id)}-title`} className="font-semibold">{CATEGORY_LABEL[c.category]}</p>
                  <p className="text-sm text-[var(--ink-2)]">
                    Reported{c.reportedBy && ` by ${c.reportedBy}`}{c.severity && ` · ${c.severity} severity`} · {when(c.observedAt)}
                  </p>
                  {c.description && <p className="mt-0.5 text-sm break-words">{c.description}</p>}
                  {c.status === 'resolved' && c.resolvedPhotoUrl && (
                    <a href={c.resolvedPhotoUrl} target="_blank" rel="noreferrer" className="mt-0.5 inline-block text-sm font-semibold underline">
                      See the after photo
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <Sheet
        open={open}
        onClose={close}
        title="Report a condition"
        description="Drop a pin where it is and add a photo. An admin reviews it."
        footer={
          <button type="submit" form="condition-form" disabled={busy} className={`${btn.primary} w-full`}>
            {busy ? 'Saving' : 'Send report'}
          </button>
        }
      >
        <form id="condition-form" onSubmit={submit} noValidate className="space-y-4">
          <Field id="cond-category" label="What is the problem" required error={errors.category}>
            <select {...fieldAria('cond-category', errors.category)} className={`${inputCls} min-h-12`} value={form.category} onChange={(e) => set({ category: e.target.value })}>
              <option value="">Choose</option>
              {Object.entries(CATEGORY_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field id="cond-description" label="Description">
            <textarea {...fieldAria('cond-description')} rows={3} maxLength={2000} className={`${inputCls} py-2`} value={form.description} onChange={(e) => set({ description: e.target.value })} />
          </Field>
          <Field id="cond-severity" label="Severity">
            <select {...fieldAria('cond-severity')} className={`${inputCls} min-h-12`} value={form.severity} onChange={(e) => set({ severity: e.target.value })}>
              <option value="">Not sure</option>
              {SEVERITIES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
            </select>
          </Field>
          <Field id="cond-asset" label="Asset it is about">
            <select {...fieldAria('cond-asset')} className={`${inputCls} min-h-12`} value={form.assetId} onChange={(e) => set({ assetId: e.target.value })}>
              <option value="">None</option>
              {(assets.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.name || a.kind}</option>)}
            </select>
          </Field>
          <Field id="cond-order" label="Inspection order number" hint="If you are on a standing inspection.">
            <input {...fieldAria('cond-order', null, true)} type="number" inputMode="numeric" min={1} className={`${inputCls} min-h-12`} value={form.order} onChange={(e) => set({ order: e.target.value })} />
          </Field>

          <fieldset className="space-y-3">
            <legend className="mb-1.5 text-[15px] font-semibold">Pin <span className="font-normal text-[var(--ink-2)]">(required)</span></legend>
            <button type="button" onClick={locate} className={`${btn.secondary} w-full`}>
              <LocateFixed size={18} aria-hidden /> Use my location
            </button>
            {locating && <p role="status" className="text-sm text-[var(--ink-2)]">{locating}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field id="cond-lat" label="Latitude">
                <input {...fieldAria('cond-lat')} {...pinAria} inputMode="decimal" className={`${inputCls} min-h-12`} value={form.lat} onChange={(e) => set({ lat: e.target.value })} />
              </Field>
              <Field id="cond-lng" label="Longitude">
                <input {...fieldAria('cond-lng')} {...pinAria} inputMode="decimal" className={`${inputCls} min-h-12`} value={form.lng} onChange={(e) => set({ lng: e.target.value })} />
              </Field>
            </div>
            {errors.pin && <p id="cond-pin-error" role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">{errors.pin}</p>}
          </fieldset>

          <Field id="cond-photo" label="Photo" hint={photo ? photo.name : 'Take a photo or choose one.'}>
            <input
              {...fieldAria('cond-photo', null, true)}
              type="file"
              accept="image/*"
              capture="environment"
              className="block w-full text-[15px]"
              onChange={(e) => {
                setPhoto(e.target.files?.[0] ?? null);
                setPhotoError(null);
              }}
            />
          </Field>
          {photoError && (
            <p role="alert" className="flex items-start gap-1.5 text-sm font-semibold text-[var(--clay-ink)]">
              <Camera size={16} aria-hidden className="mt-0.5 shrink-0" /> {photoError}
            </p>
          )}

          <Field id="cond-name" label="Your name">
            <input {...fieldAria('cond-name')} autoComplete="name" className={`${inputCls} min-h-12`} value={name} onChange={(e) => set({ name: e.target.value })} />
          </Field>
          <Field id="cond-phone" label="Your phone">
            <input {...fieldAria('cond-phone')} type="tel" autoComplete="tel" className={`${inputCls} min-h-12`} value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
          </Field>
          {submitError && <p role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">{submitError}</p>}
        </form>
      </Sheet>
    </section>
  );
}
