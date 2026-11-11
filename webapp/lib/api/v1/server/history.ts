import type { InspectionHistory } from '../types';
import { HttpError, type Caller } from './auth';
import { db, reportDate } from './db';

// The same rules as GET in app/api/profile/route.ts: any approved user may read a profile's history.
const PAGE_SIZE = 10;
const MAX_BIGINT = BigInt('9223372036854775807');
// A larger page would reach PostgREST as an offset like "1e+21", which it cannot read.
const MAX_PAGE = 100_000;

interface HistoryRow {
  id: number;
  site_id: number;
  inspection_date: string | null;
  created_at: string | null;
  sites_pa: { id: number; namesite: string; archived_at: string | null; is_active: boolean | null } | null;
}

const COLUMNS = 'id, site_id, inspection_date, created_at, sites_pa(id, namesite, archived_at, is_active)';

/**
 * One page of a steward's profile history: active, non-archived reports on a site that still exists,
 * newest first. Reports on an archived or deactivated site are listed but cannot be opened (canOpen).
 * `person` is a people.id; without it the history is the caller's own.
 */
export async function getInspectionHistory(
  caller: Caller,
  person: string | null,
  pageParam: string | null
): Promise<InspectionHistory> {
  const pageValue = Number.parseInt(pageParam ?? '1', 10);
  const page = Number.isFinite(pageValue) && pageValue > 0 ? Math.min(pageValue, MAX_PAGE) : 1;
  const empty: InspectionHistory = { items: [], page: 1, pageSize: PAGE_SIZE, total: 0 };

  // A person's history covers the reports of every login linked to them (1.0.7 AT8), and the reports credited
  // to them (person_report_credits, F016), as GET /api/profile does (1.0.7 R-F5).
  type Owner = { person_logins: { auth_user_id: string }[]; person_report_credits?: { response_id: number }[] };
  const OWNER = 'person_logins(auth_user_id), person_report_credits(response_id)';
  let userIds: string[] = [caller.userId];
  let creditIds: number[] = [];
  if (person !== null) {
    // people.id is a bigint. Anything else cannot match a row.
    if (!/^\d+$/.test(person) || BigInt(person) > MAX_BIGINT) throw new HttpError(404, 'Profile not found.');
    const { data, error } = await db().from('people').select(OWNER).eq('id', person).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new HttpError(404, 'Profile not found.');
    const owner = data as unknown as Owner;
    userIds = owner.person_logins.map((login) => login.auth_user_id);
    creditIds = (owner.person_report_credits ?? []).map((credit) => credit.response_id);
  } else {
    const { data, error } = await db()
      .from('person_logins')
      .select(`people(${OWNER})`)
      .eq('auth_user_id', caller.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    const own = data?.people as unknown as Owner | null | undefined;
    if (own) {
      userIds = own.person_logins.map((login) => login.auth_user_id);
      creditIds = (own.person_report_credits ?? []).map((credit) => credit.response_id);
    }
  }
  // A person with no linked login and no credits owns no reports, and user_id is a uuid, so the query must not run.
  if (userIds.length === 0 && creditIds.length === 0) return empty;

  const from = (page - 1) * PAGE_SIZE;
  // ponytail: credited ids go in the URL, fine for a few hundred credits per person.
  const owned = (query: ReturnType<ReturnType<ReturnType<typeof db>['from']>['select']>) => {
    if (creditIds.length === 0) return query.in('user_id', userIds);
    // An empty user_id.in.() is not sent: a person with credits and no login filters by id only.
    if (userIds.length === 0) return query.in('id', creditIds);
    return query.or(`user_id.in.(${userIds.join(',')}),id.in.(${creditIds.join(',')})`);
  };
  const active = (columns: string, options: { count: 'exact'; head?: boolean }) =>
    owned(db().from('form_responses').select(columns, options))
      .eq('is_active', true)
      .not('site_id', 'is', null)
      .is('archived_at', null);

  let { data, error, count } = await active(COLUMNS, { count: 'exact' })
    .order('inspection_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  // PostgREST refuses an offset past the last report (PGRST103) and sends no count: count on its own.
  if (error?.code === 'PGRST103') {
    ({ error, count } = await active('id', { count: 'exact', head: true }));
    data = [];
  }
  if (error) throw new Error(error.message);

  return {
    items: ((data ?? []) as unknown as HistoryRow[]).map((row) => {
      const siteArchived = row.sites_pa?.archived_at != null;
      const siteInactive = row.sites_pa?.is_active === false;
      return {
        id: row.id,
        siteId: row.site_id,
        siteSlug: row.sites_pa?.namesite ?? '',
        siteName: row.sites_pa?.namesite ?? 'Unknown site',
        siteArchived,
        siteInactive,
        date: reportDate(row),
        canOpen: row.sites_pa !== null && !siteArchived && !siteInactive,
      };
    }),
    page,
    pageSize: PAGE_SIZE,
    total: count ?? 0,
  };
}
