import { isIsoDate } from '@/lib/dates';

export const REPORT_PAGE_SIZE = 20;
export const REPORT_FILTER_LENGTH = 100;
export const REPORT_SEARCH_TOO_BROAD = 'Too many people or sites match. Type more of the name.';

export type ReportSearchTooBroad = { searchTooBroad: true };

export function positiveReportNumber(value: string | null) {
  const number = Number(value);
  return value && /^\d+$/.test(value) && Number.isSafeInteger(number) && number > 0 ? number : null;
}

export function readReportList(params: Pick<URLSearchParams, 'get'>, view: 'all' | 'site' | 'yours') {
  const text = (name: string) => (params.get(name) ?? '').trim().slice(0, REPORT_FILTER_LENGTH).replace(/\0/g, '');
  const date = (name: string) => {
    const value = params.get(name);
    return isIsoDate(value) ? value : '';
  };
  return {
    page: Math.min(positiveReportNumber(params.get('page')) ?? 1, 100_000),
    sort: params.get('sort') === 'oldest' ? 'oldest' as const : 'newest' as const,
    site: view === 'site' ? '' : text('site'),
    steward: text('steward'),
    from: date('from'),
    to: date('to'),
    q: view === 'site' ? '' : text('q'),
    who: view === 'yours' && params.get('who') !== 'all' ? 'mine' as const : 'all' as const,
  };
}

export type ReportListFilter = ReturnType<typeof readReportList>;

export interface ReportPage<Row> {
  items: Row[];
  page: number;
  pageSize: number;
  total: number;
}

export function hasReportFilters(filter: ReportListFilter) {
  return Boolean(filter.site || filter.steward || filter.from || filter.to || filter.q);
}
