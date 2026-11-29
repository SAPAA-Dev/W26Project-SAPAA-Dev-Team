'use client';

import { useEffect, useRef, useState } from 'react';
import { LocateFixed, Plus } from 'lucide-react';
import { api } from '@/lib/api/v1/client';
import type { AssetKind, AssetOwnership, LockStatus, NewAssetInput, SiteAsset } from '@/lib/api/v1/types';
import { invalidate, useApi } from '../../_lib/useApi';
import { btn, card, ErrorState, Field, fieldAria, inputCls, SectionTitle } from '../flows/ui';

const KINDS: [AssetKind, string][] = [
  ['gate', 'Gate'],
  ['sign', 'Sign'],
  ['shelter', 'Shelter'],
  ['outhouse', 'Outhouse'],
  ['trail', 'Trail'],
  ['building', 'Building'],
  ['other', 'Other'],
];
const OWNERSHIPS: [AssetOwnership, string][] = [
  ['owned', 'Owned'],
  ['on_loan', 'On loan'],
  ['on_site_not_owned', 'On site but not owned'],
];
const LOCKS: [LockStatus, string][] = [
  ['locked', 'Locked'],
  ['unlocked', 'Unlocked'],
  ['missing', 'Lock missing'],
];
const PARENT_KINDS: AssetKind[] = ['gate', 'building', 'trail'];
const label = <T extends string>(list: [T, string][], value: T) => list.find(([v]) => v === value)?.[1] ?? value;
const textarea = `${inputCls} py-2`;
const control = `${inputCls} min-h-12`;

/** "Gate · 3 signs · locked · Owned · 53.5, -113.4": what a volunteer checks against the site. */
function summary(asset: SiteAsset, children: SiteAsset[]): string {
  const signs = children.filter((c) => c.kind === 'sign').length;
  const others = children.length - signs;
  return [
    label(KINDS, asset.kind),
    signs ? `${signs} ${signs === 1 ? 'sign' : 'signs'}` : null,
    others ? `${others} other` : null,
    asset.lockStatus ? label(LOCKS, asset.lockStatus).toLowerCase() : null,
    label(OWNERSHIPS, asset.ownership),
    asset.latitude !== null && asset.longitude !== null ? `${asset.latitude.toFixed(5)}, ${asset.longitude.toFixed(5)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function AssetItem({ asset, byParent, onEdit, editing }: {
  asset: SiteAsset;
  byParent: Map<number, SiteAsset[]>;
  onEdit?: (asset: SiteAsset, button: HTMLButtonElement) => void;
  editing: boolean;
}) {
  const children = byParent.get(asset.id) ?? [];
  return (
    <li className="py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">{asset.name || label(KINDS, asset.kind)}</p>
        {onEdit && (
          <button
            type="button"
            aria-label={`Edit ${asset.name || label(KINDS, asset.kind)}`}
            data-asset-id={asset.id}
            disabled={editing}
            onClick={(event) => onEdit(asset, event.currentTarget)}
            className={`${btn.secondary} min-h-11 px-4 text-sm`}
          >
            Edit
          </button>
        )}
      </div>
      <p className="text-sm text-[var(--ink-2)]">{summary(asset, children)}</p>
      {asset.notes && <p className="mt-1 text-sm">{asset.notes}</p>}
      {children.length > 0 && (
        <ul className="mt-1 ml-4 divide-y divide-[var(--line)] border-l border-[var(--line)] pl-3">
          {children.map((c) => (
            <AssetItem key={c.id} asset={c} byParent={byParent} onEdit={onEdit} editing={editing} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Fixed assets of a site (US 8.0.6): everyone reads the list, admins add to it. */
export default function SiteAssets({ slug, isAdmin }: { slug: string; isAdmin: boolean }) {
  const key = `site-assets:${slug}`;
  const assets = useApi(key, () => api.siteAssets(slug));
  const [open, setOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<SiteAsset | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const section = useRef<HTMLElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const saving = useRef(false);
  useEffect(() => {
    if (open) form.current?.querySelector('select')?.focus();
    else trigger.current?.focus();
  }, [open]);
  useEffect(() => {
    const previous = trigger.current;
    // Reparenting mounts the asset under a different list. Restore focus after that refresh
    // only when removal of the old button left focus on the document body.
    if (!open && previous && !previous.isConnected && document.activeElement === document.body) {
      const button = section.current?.querySelector<HTMLButtonElement>(`button[data-asset-id="${previous.dataset.assetId}"]`);
      button?.focus();
      trigger.current = button ?? null;
    }
  }, [open, assets.data]);
  const [kind, setKind] = useState('');
  const [name, setName] = useState('');
  const [parent, setParent] = useState('');
  const [ownership, setOwnership] = useState<AssetOwnership>('owned');
  const [lock, setLock] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<{ kind?: string; location?: string }>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const list = assets.data ?? [];
  const byParent = new Map<number, SiteAsset[]>();
  for (const a of list) if (a.parentId !== null) byParent.set(a.parentId, [...(byParent.get(a.parentId) ?? []), a]);
  const top = list.filter((a) => a.parentId === null);
  const excludedParents = new Set<number>();
  if (editingAsset) {
    const pending = [editingAsset.id];
    while (pending.length) {
      const assetId = pending.pop()!;
      if (excludedParents.has(assetId)) continue;
      excludedParents.add(assetId);
      pending.push(...(byParent.get(assetId) ?? []).map((child) => child.id));
    }
  }
  const parents = list.filter((asset) =>
    !excludedParents.has(asset.id) && (PARENT_KINDS.includes(asset.kind) || asset.id === editingAsset?.parentId),
  );

  const openForm = (asset: SiteAsset | null, button: HTMLButtonElement) => {
    trigger.current = button;
    setEditingAsset(asset);
    setKind(asset?.kind ?? '');
    setName(asset?.name ?? '');
    setParent(asset?.parentId?.toString() ?? '');
    setOwnership(asset?.ownership ?? 'owned');
    setLock(asset?.lockStatus ?? '');
    setLat(asset?.latitude?.toString() ?? '');
    setLng(asset?.longitude?.toString() ?? '');
    setNotes(asset?.notes ?? '');
    setErrors({});
    setFailure(null);
    setNotice(null);
    setOpen(true);
  };

  const useMyLocation = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => {
        setLat(p.coords.latitude.toFixed(6));
        setLng(p.coords.longitude.toFixed(6));
        setErrors((e) => ({ ...e, location: undefined }));
      },
      () => setErrors((e) => ({ ...e, location: 'Your location could not be read.' })),
    );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving.current) return;
    const next: typeof errors = {};
    if (!kind) next.kind = 'Choose an asset type.';
    const latitude = lat.trim() === '' ? null : Number(lat);
    const longitude = lng.trim() === '' ? null : Number(lng);
    if ((latitude === null) !== (longitude === null)) next.location = 'Give both latitude and longitude, or neither.';
    else if (
      (latitude !== null && !(Math.abs(latitude) <= 90)) ||
      (longitude !== null && !(Math.abs(longitude) <= 180))
    ) {
      next.location = 'Latitude is -90 to 90 and longitude is -180 to 180.';
    }
    setErrors(next);
    setFailure(null);
    setNotice(null);
    if (next.kind || next.location) return;

    const input: NewAssetInput = {
      kind: kind as AssetKind,
      name: name.trim(),
      parentId: parent ? Number(parent) : null,
      ownership,
      lockStatus: lock ? (lock as LockStatus) : null,
      latitude,
      longitude,
      notes: notes.trim(),
    };
    const changes = editingAsset ? Object.fromEntries(Object.entries(input).filter(
      ([field, value]) => value !== editingAsset[field as keyof SiteAsset],
    )) : null;
    if (changes && Object.keys(changes).length === 0) {
      setNotice('No changes to save.');
      return;
    }
    saving.current = true;
    setBusy(true);
    try {
      if (editingAsset && changes) {
        await api.updateAsset(slug, editingAsset.id, changes);
      } else {
        await api.createAsset(slug, input);
      }
      setKind('');
      setName('');
      setParent('');
      setOwnership('owned');
      setLock('');
      setLat('');
      setLng('');
      setNotes('');
      setOpen(false);
      setNotice('Asset saved.');
      setEditingAsset(null);
      invalidate(key);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'The asset was not saved.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  return (
    <section ref={section} aria-labelledby="site-assets-title" className="mt-8">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle id="site-assets-title">Assets</SectionTitle>
        {isAdmin && (
          <button type="button" disabled={open} onClick={(event) => openForm(null, event.currentTarget)} className={`${btn.secondary} min-h-11 px-4 text-sm`}>
            <Plus size={16} aria-hidden /> Add asset
          </button>
        )}
      </div>

      {isAdmin && open && (
        <form ref={form} onSubmit={submit} noValidate aria-label={editingAsset ? "Edit asset" : "Add asset"} className={`${card} mt-3 space-y-4 p-4`}>
          <Field id="asset-kind" label="Type" required error={errors.kind}>
            <select
              {...fieldAria('asset-kind', errors.kind)}
              value={kind}
              onChange={(event) => {
                setKind(event.target.value);
                // #623: going back to the asset's saved type restores its saved lock instead of erasing it.
                setLock(event.target.value === editingAsset?.kind ? editingAsset.lockStatus ?? '' : '');
              }}
              className={control}
            >
              <option value="">Choose a type</option>
              {KINDS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field id="asset-name" label="Name">
            <input id="asset-name" value={name} maxLength={200} onChange={(e) => setName(e.target.value)} className={control} />
          </Field>
          <Field id="asset-parent" label="Belongs to" hint="For example, the gate a sign is on.">
            <select
              {...fieldAria('asset-parent', null, true)}
              value={parent}
              onChange={(e) => setParent(e.target.value)}
              className={control}
            >
              <option value="">Nothing, it stands alone</option>
              {parents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name || label(KINDS, a.kind)} ({label(KINDS, a.kind).toLowerCase()})
                </option>
              ))}
            </select>
          </Field>
          <Field id="asset-ownership" label="Ownership">
            <select
              id="asset-ownership"
              value={ownership}
              onChange={(e) => setOwnership(e.target.value as AssetOwnership)}
              className={control}
            >
              {OWNERSHIPS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          {(kind === 'gate' || lock) && (
            <Field id="asset-lock" label="Lock">
              <select id="asset-lock" value={lock} onChange={(e) => setLock(e.target.value)} className={control}>
                <option value="">Not recorded</option>
                {LOCKS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field id="asset-lat" label="Latitude" error={errors.location}>
            <input
              {...fieldAria('asset-lat', errors.location)}
              inputMode="decimal"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              className={control}
            />
          </Field>
          <Field id="asset-lng" label="Longitude">
            <input id="asset-lng" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} className={control} />
          </Field>
          <button type="button" onClick={useMyLocation} className={btn.secondary}>
            <LocateFixed size={18} aria-hidden /> Use my location
          </button>
          <Field id="asset-notes" label="Notes">
            <textarea
              id="asset-notes"
              rows={3}
              value={notes}
              maxLength={2000}
              onChange={(e) => setNotes(e.target.value)}
              className={textarea}
            />
          </Field>
          {failure && (
            <p role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">
              {failure}
            </p>
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={btn.primary}>
              {busy ? 'Saving' : 'Save asset'}
            </button>
            <button type="button" onClick={() => setOpen(false)} disabled={busy} className={btn.secondary}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {notice && <p role="status" className="mt-3 text-sm font-semibold">{notice}</p>}
      <div className={`${card} mt-3 px-4`}>
        {assets.error ? (
          <ErrorState title="The assets didn’t load" error={assets.error} onRetry={assets.refetch} />
        ) : !assets.data ? (
          <p className="py-3 text-sm text-[var(--ink-2)]">Loading</p>
        ) : top.length === 0 ? (
          <p className="py-3 text-sm text-[var(--ink-2)]">No assets recorded yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {top.map((a) => (
              <AssetItem key={a.id} asset={a} byParent={byParent} onEdit={isAdmin ? openForm : undefined} editing={open} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
