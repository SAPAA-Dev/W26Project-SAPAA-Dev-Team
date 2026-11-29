import 'server-only';

import { REPORT_PAGE_SIZE, REPORT_SEARCH_TOO_BROAD, type ReportListFilter, type ReportPage } from '@/lib/reportList';
import { db } from './db';
import { HttpError, type Caller } from './auth';

type Scope =
  | { view: 'classic' }
  | { view: 'classic-site'; siteId: number }
  | { view: 'v2'; siteSlug?: string; includeInactive?: boolean; includeInactiveSite?: boolean };

type DateRow = { id: number; inspection_date: string | null; created_at: string | null };
type CountOptions = { count: 'exact'; head: true };

export function visibleReportRows(selection: string, scope: Scope, count?: CountOptions, client = db()) {
  const table = client.from('form_responses');
  let query = (count ? table.select(selection, count) : table.select(selection)).is('archived_at', null);
  const includeInactive = scope.view === 'v2' && scope.includeInactive;
  if (!includeInactive) query = query.eq('is_active', true);
  if (scope.view !== 'classic') {
    query = query.is('sites_pa.archived_at', null);
    if (!includeInactive && !(scope.view === 'v2' && scope.includeInactiveSite)) {
      query = query.or('is_active.eq.true,is_active.is.null', { referencedTable: 'sites_pa' });
    }
  }
  if (scope.view === 'classic-site') query = query.eq('site_id', scope.siteId);
  if (scope.view === 'v2' && scope.siteSlug !== undefined) query = query.eq('sites_pa.namesite', scope.siteSlug);
  return query;
}

function literalPattern(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

type ReportQuery = ReturnType<typeof visibleReportRows>;

const REPORT_URL_BUDGET = 8_000; // Leave room below the measured local gateway limit of 8,199 bytes.

// #621: SQL matching removed the id lists, but each search term is in the URL several times. Two long
// non-ASCII filters, percent-encoded, can still pass the gateway limit, so refuse them before dispatch.
async function fetchReportQuery(input: RequestInfo | URL, init?: RequestInit) {
  const url = input instanceof Request ? input.url : String(input);
  if (Buffer.byteLength(url) > REPORT_URL_BUDGET) return new Response(null, { status: 414 });
  return fetch(input, init);
}

async function checkReportQuery<T extends { status: number; error: { message: string } | null }>(query: PromiseLike<T>) {
  const result = await query;
  if (result.status === 414) throw new HttpError(400, REPORT_SEARCH_TOO_BROAD);
  if (result.error) throw new Error(result.error.message);
  return result;
}

function filteredReports(
  caller: Caller,
  scope: Scope,
  filter: ReportListFilter,
  stewardQuestionIds: number[],
) {
  const embeds: string[] = [];
  const apply: Array<(query: ReportQuery) => void> = [];

  // #621: names and sites match in SQL (report_people, report_site in 20261127010000_search_reports_in_sql.sql),
  // so the URL carries only the search text, never a list of matching ids.
  function embedMatch(alias: string, relationship: string, column: string, term: string) {
    embeds.push(`${alias}:${relationship}()`);
    apply.push((query) => { query.filter(`${alias}.${column}`, 'imatch', literalPattern(term)); });
    return `${alias}.not.is.null`;
  }

  // report_people: the person of the report's login and (#504) the person credited with the report.
  function stewardMatches(alias: string, peopleAlias: string, term: string) {
    const matches = [embedMatch(peopleAlias, 'report_people', 'display_name', term)];
    if (!stewardQuestionIds.length) return matches;

    const pattern = JSON.stringify(literalPattern(term));
    function embed(name: string, publicOnly: boolean) {
      embeds.push(`${name}:answers()`);
      apply.push((query) => {
        query.in(`${name}.question_id`, stewardQuestionIds);
        query.or(
          `obs_comm.imatch.${pattern},and(obs_comm.is.null,obs_value.imatch.${pattern})`,
          { referencedTable: name },
        );
        if (publicOnly) query.or('is_hidden.eq.false,is_hidden.is.null', { referencedTable: name });
      });
    }

    // The same owner/admin rule as visibleAnswers. A hidden name cannot affect another steward's count.
    embed(alias, !caller.isAdmin);
    matches.push(`${alias}.not.is.null`);
    if (!caller.isAdmin) {
      const ownerAlias = `${alias}_owner`;
      embed(ownerAlias, false);
      matches.push(`and(user_id.eq.${caller.userId},${ownerAlias}.not.is.null)`);
    }
    return matches;
  }

  if (filter.q) {
    const pattern = literalPattern(filter.q);
    // Not a second `sites_pa` embed: it would take the site visibility filters of visibleReportRows (QA S5-PM-40).
    const siteMatch = embedMatch('search_site', 'report_site', 'namesite', filter.q);
    const matches = stewardMatches('search_steward', 'search_people', filter.q);
    apply.push((query) => {
      query.or([`inspection_no.imatch.${JSON.stringify(pattern)}`, siteMatch, ...matches].join(','));
    });
  }
  if (filter.steward) {
    const matches = stewardMatches('filter_steward', 'filter_people', filter.steward);
    apply.push((query) => { query.or(matches.join(',')); });
  }

  const reportClient = db(fetchReportQuery);
  return (selection: string, count?: CountOptions) => {
    const query = visibleReportRows([selection, ...embeds].join(', '), scope, count, reportClient);
    for (const filterQuery of apply) filterQuery(query);
    if (filter.who === 'mine') query.eq('user_id', caller.userId);
    if (filter.site) query.filter('sites_pa.namesite', 'imatch', literalPattern(filter.site)).not('sites_pa', 'is', null);
    return query;
  };
}

export async function readReportPage<Row extends DateRow>(
  caller: Caller,
  scope: Scope,
  selection: string,
  filter: ReportListFilter,
  stewardQuestionIds: number[] = [],
): Promise<ReportPage<Row>> {
  const pageSize = REPORT_PAGE_SIZE;
  if (filter.from && filter.to && filter.from > filter.to) {
    return { items: [], page: 1, pageSize, total: 0 };
  }
  const visibleScope = scope.view === 'v2' && !caller.isAdmin
    ? { ...scope, includeInactive: false, includeInactiveSite: false }
    : scope;
  const base = filteredReports(caller, visibleScope, filter, stewardQuestionIds);
  const ascending = filter.sort === 'oldest';
  const keys = 'id, inspection_date, created_at, sites_pa' + (scope.view === 'classic' ? '()' : '!inner()');
  const stream = (legacy: boolean, select: string, count?: CountOptions) => {
    const query = base(select, count);
    const column = legacy ? 'created_at' : 'inspection_date';
    if (legacy) query.is('inspection_date', null);
    else query.not('inspection_date', 'is', null);
    if (filter.from) query.gte(column, legacy ? `${filter.from}T00:00:00Z` : filter.from);
    if (filter.to) query.lte(column, legacy ? `${filter.to}T23:59:59.999999Z` : filter.to);
    return count ? query : query.order(column, { ascending, nullsFirst: false }).order('id', { ascending });
  };
  const countRows = async (legacy: boolean) => {
    const { count } = await checkReportQuery(stream(legacy, keys, { count: 'exact', head: true }));
    return count ?? 0;
  };
  const readRows = async <Result extends DateRow>(legacy: boolean, select: string, offset: number, size: number) => {
    const { data } = await checkReportQuery(stream(legacy, select).range(offset, offset + size - 1));
    return (data ?? []) as unknown as Result[];
  };

  const [datedCount, legacyCount] = await Promise.all([countRows(false), countRows(true)]);
  const total = datedCount + legacyCount;
  const page = Math.min(filter.page, Math.max(1, Math.ceil(total / pageSize)));
  const offset = (page - 1) * pageSize;
  const compare = (dated: DateRow, legacy: DateRow) => {
    if (!legacy.created_at) return -1;
    const date = dated.inspection_date!;
    const legacyDay = legacy.created_at.slice(0, 10);
    const time = /^00:00:00(?:\.0+)?(?:\+00:00|Z)$/.test(legacy.created_at.slice(11)) ? 0 : -1;
    const order = date.localeCompare(legacyDay) || time || dated.id - legacy.id;
    return ascending ? order : -order;
  };

  // PostgREST cannot order by COALESCE. Find how many rows from each sorted stream precede the page,
  // then merge at most one page from each. A deep link does not download all preceding reports.
  let first = Math.max(0, offset - legacyCount);
  let last = Math.min(offset, datedCount);
  while (first < last) {
    const middle = Math.floor((first + last) / 2);
    const [[dated], [legacy]] = await Promise.all([
      readRows(false, keys, middle, 1),
      readRows(true, keys, offset - middle - 1, 1),
    ]);
    if (dated && legacy && compare(dated, legacy) < 0) first = middle + 1;
    else last = middle;
  }
  const legacyOffset = offset - first;
  const [dated, legacy] = await Promise.all([
    first < datedCount ? readRows<Row>(false, selection, first, pageSize) : [],
    legacyOffset < legacyCount ? readRows<Row>(true, selection, legacyOffset, pageSize) : [],
  ]);

  const items: Row[] = [];
  let datedIndex = 0;
  let legacyIndex = 0;
  while (items.length < pageSize && (datedIndex < dated.length || legacyIndex < legacy.length)) {
    if (datedIndex < dated.length && (legacyIndex === legacy.length || compare(dated[datedIndex], legacy[legacyIndex]) < 0)) {
      items.push(dated[datedIndex++]);
    } else {
      items.push(legacy[legacyIndex++]);
    }
  }
  return { items, page, pageSize, total };
}