import 'server-only';

import { REPORT_PAGE_SIZE, type ReportListFilter, type ReportPage } from '@/lib/reportList';
import { db, fetchAll } from './db';
import type { Caller } from './auth';

type Scope =
  | { view: 'classic' }
  | { view: 'classic-site'; siteId: number }
  | { view: 'v2'; siteSlug?: string; includeInactive?: boolean; includeInactiveSite?: boolean };

type DateRow = { id: number; inspection_date: string | null; created_at: string | null };
type CountOptions = { count: 'exact'; head: true };

export function visibleReportRows(selection: string, scope: Scope, count?: CountOptions) {
  const table = db().from('form_responses');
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

/**
 * Filters for the reports of people whose display name matches: by any linked login, and (#504) by the reports
 * credited to a person (person_report_credits, F016), as the person list counts them.
 * ponytail: ids go in the URL, fine for a few hundred matches.
 */
async function linkedMatches(name: string) {
  if (!name) return [];
  const pattern = literalPattern(name);
  const [logins, credits] = await Promise.all([
    fetchAll<{ auth_user_id: string }>((from, to) =>
      db().from('person_logins').select('auth_user_id, people!inner()')
        .filter('people.display_name', 'imatch', pattern)
        .order('auth_user_id').range(from, to)
    ),
    fetchAll<{ response_id: number }>((from, to) =>
      db().from('person_report_credits').select('response_id, people!inner()')
        .filter('people.display_name', 'imatch', pattern)
        .order('response_id').range(from, to)
    ),
  ]);
  return [
    logins.length ? `user_id.in.(${logins.map(({ auth_user_id }) => auth_user_id).join(',')})` : '',
    credits.length ? `id.in.(${credits.map(({ response_id }) => response_id).join(',')})` : '',
  ].filter(Boolean);
}

// Not an embed: PostgREST sends the `sites_pa.*` filters of visibleReportRows to a second, filtered
// `search_site:sites_pa()` embed and leaves the inner embed unfiltered, so inactive and archived sites leak (QA S5-PM-40).
async function matchingSites(name: string) {
  if (!name) return [];
  return (await fetchAll<{ id: number }>((from, to) =>
    db().from('sites_pa').select('id').filter('namesite', 'imatch', literalPattern(name)).order('id').range(from, to)
  )).map(({ id }) => id);
}

type ReportQuery = ReturnType<typeof visibleReportRows>;

async function filteredReports(
  caller: Caller,
  scope: Scope,
  filter: ReportListFilter,
  stewardQuestionIds: number[],
) {
  const [searchLinked, stewardLinked, searchSites] = await Promise.all([
    linkedMatches(filter.q), linkedMatches(filter.steward), matchingSites(filter.q),
  ]);

  const embeds: string[] = [];
  const apply: Array<(query: ReportQuery) => void> = [];

  function stewardMatches(alias: string, term: string, linked: string[]) {
    const matches = [...linked];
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
    const matches = stewardMatches('search_steward', filter.q, searchLinked);
    const siteMatches = searchSites.length ? [`site_id.in.(${searchSites.join(',')})`] : [];
    apply.push((query) => {
      query.or([`inspection_no.imatch.${JSON.stringify(pattern)}`, ...siteMatches, ...matches].join(','));
    });
  }
  if (filter.steward) {
    const matches = stewardMatches('filter_steward', filter.steward, stewardLinked);
    apply.push((query) => {
      if (matches.length) query.or(matches.join(','));
      else query.is('id', null);
    });
  }

  return (selection: string, count?: CountOptions) => {
    const query = visibleReportRows([selection, ...embeds].join(', '), scope, count);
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
  const base = await filteredReports(caller, visibleScope, filter, stewardQuestionIds);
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
    const { count, error } = await stream(legacy, keys, { count: 'exact', head: true });
    if (error) throw new Error(error.message);
    return count ?? 0;
  };
  const readRows = async <Result extends DateRow>(legacy: boolean, select: string, offset: number, size: number) => {
    const { data, error } = await stream(legacy, select).range(offset, offset + size - 1);
    if (error) throw new Error(error.message);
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
