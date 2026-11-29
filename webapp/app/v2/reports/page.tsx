'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { ChevronRight, FilePen } from 'lucide-react';
import { api } from '@/lib/api/v1/client';
import type { Report } from '@/lib/api/v1/types';
import { useDrafts } from '@/app/v2/_components/flows/drafts';
import { useSites } from '@/app/v2/_components/sites/useSites';
import { AdminArchivedReports } from '@/app/v2/_components/admin/lazy';
import { Tag } from '@/app/v2/_components/admin/membership/common';
import { formatDate, monthLabel, reportPerson, since } from '@/app/v2/_components/flows/format';
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  NaturalnessPill,
  PageHeader,
  SearchField,
  Segmented,
  btn,
  card,
  tabBarPadding,
  useNow,
} from '@/app/v2/_components/flows/ui';

import { ReportListFilters, ReportPageNav, useReportList, useReportPage } from '@/components/site-detail/ReportListControls';

type Who = 'mine' | 'all';

export default function ReportsPage() {
  const controls = useReportList('yours');
  const { who } = controls.filter;
  const reports = useReportPage(`reports:page:${who}:`, controls.request, api.reportPage);
  const { me, sites, draftOwnerId } = useSites();
  const drafts = useDrafts(draftOwnerId, sites);
  const now = useNow(drafts.some((draft) => draft.updatedAt) ? 30_000 : null);

  const groups = useMemo(() => {
    const out = new Map<string, Report[]>();
    for (const r of reports.data?.items ?? []) {
      const k = r.date?.slice(0, 7) ?? 'none';
      out.set(k, [...(out.get(k) ?? []), r]);
    }
    return [...out];
  }, [reports.data]);

  return (
    <>
      <PageHeader eyebrow={null} title="Reports" action={<AdminArchivedReports />}>
        <div className="flex gap-2">
          <Segmented<Who>
            label="Whose reports"
            value={who}
            onChange={(value) => controls.set('who', value)}
            options={[
              ['mine', 'Yours'],
              ['all', 'All'],
            ]}
          />
          <SearchField label="Search reports" placeholder="Search reports" value={controls.text('q')} onChange={(value) => controls.set('q', value)} />
        </div>
      </PageHeader>

      <main className="mx-auto max-w-3xl px-4 pt-2 md:px-8" style={tabBarPadding}>
        {drafts.length > 0 && (
          <section aria-labelledby="drafts-h" className="mb-7">
            <h2 id="drafts-h" className="text-[15px] font-bold">
              Drafts on this device
            </h2>
            <ul className="mt-2 space-y-2">
              {drafts.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={`/v2/sites/${encodeURIComponent(d.slug)}/inspect`}
                    className={`${card} lift flex min-h-16 items-center gap-3 py-3 pr-3 pl-4 before:absolute before:inset-y-3 before:left-0 before:w-1 before:rounded-r-full before:bg-[var(--honey)]`}
                  >
                    <FilePen size={20} aria-hidden className="shrink-0 text-[var(--st-due-ink)]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{d.siteName}</span>
                      <span className="block text-sm text-[var(--ink-2)]">
                        {d.sectionCount ? `Section ${Math.min((d.sectionIndex ?? 0) + 1, d.sectionCount)} of ${d.sectionCount}` : 'Saved on this device'}
                        {d.updatedAt ? `, saved ${since(now - d.updatedAt)}` : null}
                      </span>
                    </span>
                    <span className="text-[15px] font-bold">Resume</span>
                    <ChevronRight size={18} aria-hidden className="shrink-0 text-[var(--ink-2)]" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <ReportListFilters list={controls} site />
        {me?.role === 'admin' && who === 'all' && (
          // #524: All shows reports on active sites. The Admin Dashboard total also counts inactive sites.
          <label className="mt-3 flex min-h-11 items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={controls.inactiveSites}
              onChange={(event) => controls.set('inactiveSites', event.target.checked ? '1' : '')}
              className="h-5 w-5"
            />
            Include reports on inactive sites
          </label>
        )}
        <ReportPageNav data={reports.error ? undefined : reports.data} updating={reports.updating} onPage={(page) => controls.set('page', String(page))} />

        {reports.error ? (
          <ErrorState title="Reports did not load" error={reports.error} onRetry={reports.refetch} />
        ) : !reports.data ? (
          <ListSkeleton label="Loading reports" />
        ) : reports.data.items.length === 0 ? (
          controls.filtered ? (
            <EmptyState title="No reports match your filters" />
          ) : who === 'mine' ? (
            <EmptyState title="You have not filed a report yet" body="Reports you submit appear here.">
              <Link href="/v2/sites" className={btn.primary}>
                Find a site to inspect
              </Link>
              <button type="button" onClick={() => controls.set('who', 'all')} className={btn.secondary}>
                Show all reports
              </button>
            </EmptyState>
          ) : (
            <EmptyState title="No reports yet" body="Reports appear here once a steward submits an inspection." />
          )
        ) : (
          <>
            {groups.map(([k, items]) => (
              // Below-the-fold months rise in as they scroll into view, and skip layout until near.
              <section key={k} aria-labelledby={`m-${k}`} className="reveal mt-5 [contain-intrinsic-size:auto_400px] [content-visibility:auto] first-of-type:mt-1">
                <div className="flex items-baseline justify-between py-2">
                  <h2 id={`m-${k}`} className="text-[15px] font-bold">
                    {k === 'none' ? 'No date' : monthLabel(k)}
                  </h2>
                  <span className="num text-[13px] text-[var(--ink-2)]">
                    {items.length} {items.length === 1 ? 'report' : 'reports'} on this page
                  </span>
                </div>
                <ul className={`${card} divide-y divide-[var(--line)] overflow-hidden`}>
                  {items.map((r) => (
                    <li key={r.id}>
                      <ReportRow r={r} showPerson={who === 'all'} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </main>
    </>
  );
}

/** Date · number, as on the You page. On "Yours" every row is yours, so the person is left off. */
function ReportRow({ r, showPerson }: { r: Report; showPerson: boolean }) {
  const person = r.isOwn ? 'You' : reportPerson(r) ?? 'Unknown steward';
  return (
    <Link
      href={`/v2/reports/${r.id}`}
      className="press flex min-h-16 items-center gap-3 px-4 py-3 [--press-scale:0.99] hover:bg-[var(--bg-sunken)] active:bg-[var(--bg-sunken)]"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-semibold">{r.siteName}</span>
        <span className="mt-0.5 flex flex-wrap gap-x-1.5 text-sm text-[var(--ink-2)]">
          <span className="whitespace-nowrap">{formatDate(r.date)}</span>
          <span className="num whitespace-nowrap">· {r.inspectionNo ?? `#${r.id}`}</span>
          {showPerson && <span className="min-w-0 truncate">· {person}</span>}
          {r.siteInactive && <Tag tone="warn">Inactive site</Tag>}
        </span>
      </span>
      <NaturalnessPill value={r.naturalness} />
      <ChevronRight size={18} aria-hidden className="shrink-0 text-[var(--ink-2)]" />
    </Link>
  );
}
