'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useApi } from '@/app/v2/_lib/useApi';
import { hasReportFilters, readReportList, REPORT_FILTER_LENGTH, REPORT_SEARCH_TOO_BROAD, type ReportPage, type ReportSearchTooBroad } from '@/lib/reportList';

const FILTERS = ['site', 'steward', 'from', 'to', 'q'] as const;
type Field = (typeof FILTERS)[number] | 'sort' | 'page' | 'who' | 'inactiveSites';

export function useReportList(view: 'all' | 'site' | 'yours') {
  const urlParams = useSearchParams();
  const [localSearch, setLocalSearch] = useState<string | null>(null);
  // Next updates useSearchParams in a transition. Keep text input updates synchronous.
  const params = localSearch !== null && window.location.search === localSearch
    ? new URLSearchParams(localSearch)
    : urlParams ?? new URLSearchParams();
  const filter = readReportList(params, view);
  const text = JSON.stringify([filter.q, filter.site, filter.steward]);
  const [settledText, setSettledText] = useState(text);

  useEffect(() => {
    if (text === settledText) return;
    const timer = window.setTimeout(() => setSettledText(text), 250);
    return () => window.clearTimeout(timer);
  }, [text, settledText]);

  const request = new URLSearchParams();
  for (const field of FILTERS) {
    if (filter[field]) request.set(field, filter[field]);
  }
  if (filter.page > 1) request.set('page', String(filter.page));
  if (filter.sort === 'oldest') request.set('sort', filter.sort);
  if (view === 'yours' && filter.who === 'all') request.set('who', 'all');
  // #524: the server honours this for admins only.
  const inactiveSites = view === 'yours' && filter.who === 'all' && params.get('inactiveSites') === '1';
  if (inactiveSites) request.set('inactiveSites', '1');
  if (view === 'site' && params.get('report')) request.set('report', params.get('report')!);

  function update(change: (params: URLSearchParams) => void) {
    const url = new URL(window.location.href);
    change(url.searchParams);
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    setLocalSearch(url.search);
  }

  return {
    filter,
    filtered: hasReportFilters(filter) || inactiveSites,
    inactiveSites,
    request: text === settledText ? request.toString() : null,
    text: (field: 'site' | 'steward' | 'q') => params.get(field)?.slice(0, REPORT_FILTER_LENGTH) ?? '',
    set(field: Field, value: string) {
      if (field === 'q' || field === 'site' || field === 'steward') value = value.slice(0, REPORT_FILTER_LENGTH);
      update((next) => {
        const previous = next.get(field);
        if (!value || (field === 'page' && value === '1') || (field === 'sort' && value === 'newest') ||
          (field === 'who' && value === 'mine')) next.delete(field);
        else next.set(field, value);
        if (field !== 'page' && next.get(field) !== previous) next.delete('page');
      });
    },
    clear() {
      update((next) => {
        next.delete('page');
        next.delete('inactiveSites');
        for (const field of FILTERS) next.delete(field);
      });
    },
  };
}

export function useReportPage<Page extends ReportPage<unknown>>(
  scope: string | null,
  request: string | null,
  fetchPage: (request: string) => Promise<Page | ReportSearchTooBroad>,
) {
  const key = scope !== null && request !== null ? scope + request : null;
  const result = useApi(key, async () => {
    const page = await fetchPage(request!);
    if ('searchTooBroad' in page) throw new Error(REPORT_SEARCH_TOO_BROAD);
    return page;
  }, scope ?? undefined);
  return { ...result, updating: result.loading && Boolean(result.data) };
}

const control = 'min-h-11 w-full min-w-0 rounded-lg border border-[var(--ink-2,var(--text-muted))] bg-[var(--surface,var(--surface-white))] px-3 text-base text-[var(--ink,var(--text-primary))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,var(--brand-deep))]';
const button = 'min-h-11 rounded-lg border border-current px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 aria-disabled:cursor-default aria-disabled:border-transparent';

export function ReportListFilters({ list, site = false }: { list: ReturnType<typeof useReportList>; site?: boolean }) {
  const { filter, set } = list;
  const label = 'grid min-w-0 gap-1 text-sm font-semibold';
  return (
    <fieldset className="text-[var(--ink,var(--brand-deep))]">
      <legend className="sr-only">Report filters</legend>
      <div className="grid gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3">
        {site && (
          <label className={label}>
            Site name
            <input type="search" value={list.text('site')} maxLength={REPORT_FILTER_LENGTH} onChange={(event) => set('site', event.target.value)} className={control} />
          </label>
        )}
        <label className={label}>
          Steward name
          <input type="search" value={list.text('steward')} maxLength={REPORT_FILTER_LENGTH} onChange={(event) => set('steward', event.target.value)} className={control} />
        </label>
        <label className={label}>
          Sort by inspection date
          <select value={filter.sort} onChange={(event) => set('sort', event.target.value)} className={control}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
        <label className={label}>
          Inspection date from
          <input type="date" value={filter.from} onChange={(event) => set('from', event.target.value)} className={control} />
        </label>
        <label className={label}>
          Inspection date to
          <input type="date" value={filter.to} onChange={(event) => set('to', event.target.value)} className={control} />
        </label>
        {list.filtered && (
          <button type="button" onClick={list.clear} className={`${button} self-end justify-self-start`}>Clear filters</button>
        )}
      </div>
      {filter.from && filter.to && filter.from > filter.to && (
        <p role="status" className="mt-2 text-sm">The start date must be on or before the end date.</p>
      )}
    </fieldset>
  );
}

export function ReportPageNav({
  data, updating, onPage,
}: {
  data?: ReportPage<unknown>;
  updating: boolean;
  onPage: (page: number) => void;
}) {
  const page = data?.page ?? 1;
  const last = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const canGoBack = Boolean(data && !updating && page > 1);
  const canGoNext = Boolean(data && !updating && page < last);
  return (
    <nav aria-label="Report pages" className="my-3 flex flex-wrap items-center gap-3 text-sm text-[var(--ink,var(--brand-deep))]">
      <button type="button" aria-disabled={!canGoBack} onClick={() => { if (canGoBack) onPage(page - 1); }} className={button}>
        Previous
      </button>
      <button type="button" aria-disabled={!canGoNext} onClick={() => { if (canGoNext) onPage(page + 1); }} className={button}>
        Next
      </button>
      <p role="status">
        {data && (data.total ? `Page ${page} of ${last} · ` : '')}
        {data && `${data.total} ${data.total === 1 ? 'report' : 'reports'}`}
        {data && updating && ' · Updating reports…'}
      </p>
    </nav>
  );
}
