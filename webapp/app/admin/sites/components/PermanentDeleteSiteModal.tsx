'use client';

import { AlertTriangle, Trash2, X } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { getSiteDeleteRows, INCOMPLETE_SITE_DELETE_IMPACT } from '@/lib/siteDeleteImpact';
import {
  SiteDeleteImpact,
  SiteSummary,
} from '@/utils/supabase/sites';

interface PermanentDeleteSiteModalProps {
  site: SiteSummary | null;
  impact: SiteDeleteImpact | null;
  loading: boolean;
  deleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function PermanentDeleteSiteModal({
  site,
  impact,
  loading,
  deleting,
  error,
  onCancel,
  onConfirm,
}: PermanentDeleteSiteModalProps) {
  const cancelButton = useRef<HTMLButtonElement>(null);
  const siteId = site?.id;

  useLayoutEffect(() => {
    if (siteId !== undefined) cancelButton.current?.focus();
  }, [siteId]);

  if (!site) return null;

  const rows = getSiteDeleteRows(impact, site.id);
  const impactError = error ?? (impact?.siteId === site.id && !rows ? INCOMPLETE_SITE_DELETE_IMPACT : null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="permanent-delete-site-title"
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b p-6">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-red-700" />
            <h2
              id="permanent-delete-site-title"
              className="text-xl font-bold text-red-800"
            >
              Permanently Delete Site
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            aria-label="Close permanent delete confirmation"
            className="rounded-lg p-2 hover:bg-gray-100 disabled:opacity-50"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div
          role="region"
          aria-label="Connected records"
          className="min-h-0 space-y-4 overflow-y-auto p-6"
          tabIndex={0}
        >
          <p className="text-gray-900">
            Permanently delete <strong>{site.namesite}</strong>?
          </p>

          <p className="text-sm text-gray-600">
            This permanently deletes the site. The inspection records stay in the database and lose their site link. Unshared condition and completion photos are also deleted.
          </p>

          {loading && (
            <p role="status" data-testid="permanent-delete-impact-loading" className="text-gray-600">
              Loading connected records...
            </p>
          )}

          {rows && (
            <>
              <section aria-labelledby="permanent-delete-records" className="rounded-xl bg-red-50 p-4 text-red-900">
                <h3 id="permanent-delete-records" className="mb-2 font-semibold">Records to delete</h3>
                <ImpactRows rows={rows.deleted} />
              </section>
              <section aria-labelledby="permanent-keep-records" className="rounded-xl bg-gray-50 p-4 text-gray-900">
                <h3 id="permanent-keep-records" className="mb-2 font-semibold">Records to keep</h3>
                <ImpactRows rows={rows.kept} />
              </section>
            </>
          )}

          <p className="text-sm text-gray-600">
            Map boundaries stay on the map.
          </p>

          {impactError && (
            <p role="alert" className="text-sm text-red-700">
              {impactError}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t p-4 sm:p-6">
          <button
            ref={cancelButton}
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="rounded-xl border px-5 py-2.5 text-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            data-testid="confirm-permanent-delete-site"
            onClick={onConfirm}
            disabled={loading || deleting || !rows}
            className="inline-flex items-center gap-2 rounded-xl bg-red-700 px-5 py-2.5 text-white disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            {deleting ? 'Deleting...' : 'Delete Permanently'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ImpactRows({ rows }: { rows: [string, number][] }) {
  return (
    <dl className="space-y-1">
      {rows.map(([label, count]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt>{label}</dt>
          <dd className="font-semibold tabular-nums">{count.toLocaleString('en-CA')}</dd>
        </div>
      ))}
    </dl>
  );
}
