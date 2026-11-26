import React from 'react';
import { render, screen } from '@testing-library/react';
import { PostgrestClient } from '@supabase/postgrest-js';
import ActiveSirSummary from '@/app/admin/dashboard/ActiveSirSummary';
import { getSirSummary } from '@/utils/supabase/statistics';
import { listReportsPage } from '@/lib/api/v1/server/reports';
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import type { Caller } from '@/lib/api/v1/server/auth';

// #524 AT1: the Dashboard number "Reports > All shows N" and the Reports > All total come from
// one fixture. Both read it through a real PostgREST client, and a small in-memory PostgREST
// evaluates the filters each one sends. An unknown filter fails the test, so a new rule in
// either query must be added here before the totals can agree again.
jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));
jest.mock('react-chartjs-2', () => ({ Pie: () => null }));
jest.mock('chart.js', () => ({ Chart: { register: jest.fn() }, ArcElement: {}, Tooltip: {}, Legend: {} }));

type Row = Record<string, unknown>;
const sites: Record<string, Row | null> = {
  active: { id: 1, namesite: 'Active Site', is_active: true, archived_at: null },
  inactive: { id: 2, namesite: 'Inactive Site', is_active: false, archived_at: null },
  archived: { id: 3, namesite: 'Archived Site', is_active: true, archived_at: '2026-11-01T00:00:00Z' },
  unflagged: { id: 4, namesite: 'Unflagged Site', is_active: null, archived_at: null },
  none: null,
};
const reportStates = {
  active: { is_active: true, archived_at: null },
  disabled: { is_active: false, archived_at: null },
  archived: { is_active: true, archived_at: '2026-11-02T00:00:00Z' },
};
// Every report state on every kind of site, once with an inspection date and once without (legacy).
const reports = Object.entries(sites).flatMap(([, site]) => Object.values(reportStates).flatMap((state) =>
  [true, false].map((dated) => ({ site, state, dated })),
)).map(({ site, state, dated }, index) => ({
  id: index + 1,
  site_id: site?.id ?? null,
  user_id: null,
  inspection_no: null,
  inspection_date: dated ? `2026-10-${String(index + 1).padStart(2, '0')}` : null,
  created_at: `2026-10-${String(index + 1).padStart(2, '0')}T12:00:00Z`,
  ...state,
  sites_pa: site,
}));
const questions = [
  { id: 13, 'question key': 'Q13_FirstandLastNameForGuests' },
  { id: 31, 'question key': 'Q31_Naturalness' },
  { id: 42, 'question key': 'Q42_ReasonForVisit' },
];

function matches(row: Row, column: string, condition: string): boolean {
  if (column === 'or') {
    return condition.slice(1, -1).split(',').some((part) => {
      const dot = part.indexOf('.');
      return matches(row, part.slice(0, dot), part.slice(dot + 1));
    });
  }
  const value = row[column];
  if (condition === 'is.null') return value === null || value === undefined;
  if (condition === 'not.is.null') return value !== null && value !== undefined;
  if (condition === 'eq.true') return value === true;
  if (condition.startsWith('like.')) return String(value).startsWith(condition.slice(5).replace(/[%*]$/, ''));
  throw new Error(`The fake PostgREST does not know ${column}=${condition}`);
}

function postgrest(input: RequestInfo | URL, init?: RequestInit) {
  const url = new URL(String(input));
  const table = url.pathname.split('/').pop();
  const params = url.searchParams;
  let rows: Row[] = [];
  if (table === 'questions') rows = questions;
  if (table === 'form_responses') rows = reports;
  if (table === 'form_responses' || table === 'questions') {
    for (const [key, condition] of params) {
      if (['select', 'order', 'offset', 'limit'].includes(key)) continue;
      if (key.startsWith('sites_pa.')) {
        // A filter on an embedded table removes the embed; !inner below then removes the row.
        rows = rows.map((row) => row.sites_pa && !matches(row.sites_pa as Row, key.slice(9), condition) ? { ...row, sites_pa: null } : row);
      } else {
        rows = rows.filter((row) => matches(row, key, condition));
      }
    }
    if (params.get('select')?.includes('sites_pa!inner')) rows = rows.filter((row) => row.sites_pa);
  }
  // answers and person_logins: the fixture has none.
  const total = rows.length;
  const offset = Number(params.get('offset') ?? 0);
  const page = params.has('limit') ? rows.slice(offset, offset + Number(params.get('limit'))) : rows;
  const headers = { 'Content-Range': `*/${total}`, 'Content-Type': 'application/json' };
  return Promise.resolve(new Response(init?.method === 'HEAD' ? null : JSON.stringify(page), { headers }));
}

const admin: Caller = { userId: '00000000-0000-0000-0000-000000000003', isAdmin: true, email: null };
const steward: Caller = { ...admin, isAdmin: false };

beforeEach(() => {
  jest.mocked(createClient).mockResolvedValue({
    auth: { getUser: jest.fn().mockResolvedValue({ data: { user: { id: 'admin', app_metadata: { role: 'admin', authenticated: true } } }, error: null }) },
  } as never);
  jest.mocked(createServerSupabase).mockReturnValue(
    new PostgrestClient('https://reports.test', { fetch: postgrest, retry: false }) as unknown as ReturnType<typeof createServerSupabase>,
  );
});

it('(#524 AT1) the Dashboard "Reports > All shows N" equals the Reports > All total for one fixture', async () => {
  render(<ActiveSirSummary galleryImageCount={0} />);
  const breakdown = await screen.findByTestId('overview-site-breakdown');
  const shown = Number(breakdown.textContent?.match(/Reports > All shows (\d+)/)?.[1]);
  const summary = await getSirSummary();

  // 10 active reports: 2 on the inactive site, 4 on the archived site or no site.
  expect(summary).toMatchObject({ totalActiveSirs: 10, inactiveSiteSirs: 2, unlistedSiteSirs: 4 });
  expect(shown).toBe(4);
  await expect(listReportsPage(admin, new URLSearchParams('who=all'))).resolves.toMatchObject({ total: shown });
  await expect(listReportsPage(steward, new URLSearchParams('who=all'))).resolves.toMatchObject({ total: shown });
});

it('(#524 AT1) "Show reports on inactive sites" adds exactly the inactive-site count, marked, for an admin only', async () => {
  const summary = await getSirSummary();
  const shown = summary.totalActiveSirs - summary.inactiveSiteSirs - summary.unlistedSiteSirs;

  const withInactive = await listReportsPage(admin, new URLSearchParams('who=all&inactiveSites=1'));
  expect(withInactive.total).toBe(shown + summary.inactiveSiteSirs);
  expect(withInactive.items.filter((report) => report.siteInactive).map(({ siteName }) => siteName))
    .toEqual(Array(summary.inactiveSiteSirs).fill('Inactive Site'));

  // A steward who sends the flag gets the default scope and no marker.
  const forSteward = await listReportsPage(steward, new URLSearchParams('who=all&inactiveSites=1'));
  expect(forSteward.total).toBe(shown);
  expect(forSteward.items.some((report) => report.siteInactive)).toBe(false);
});
