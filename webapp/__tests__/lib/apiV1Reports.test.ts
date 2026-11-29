/**
 * @jest-environment node
 */
import { createServerSupabase } from '@/utils/supabase/server';
import * as formsQueries from '@/utils/supabase/forms';
import * as reportsQueries from '@/utils/supabase/reports';
import { HttpError, type Caller } from '@/lib/api/v1/server/auth';
import { createReport, getReport, getReportAnswers, listReports, updateReport } from '@/lib/api/v1/server/reports';
import { getInspectionHistory } from '@/lib/api/v1/server/history';
import { getMe } from '@/lib/api/v1/server/me';
import { loadSites } from '@/lib/api/v1/server/sites';

jest.mock('@/utils/supabase/server', () => ({ createServerSupabase: jest.fn(), createClient: jest.fn() }));
jest.mock('@/utils/supabase/reports', () => ({
  addSiteInspectionReport: jest.fn(),
  completeSiteInspectionSubmission: jest.fn(),
  getFormResponseById: jest.fn(),
  getHiddenQuestionIdsByResponseId: jest.fn(),
  requireReportWriter: jest.fn(),
  rollbackSiteInspectionSubmission: jest.fn(),
  updateSiteInspectionAnswers: jest.fn(),
  uploadSiteInspectionAnswers: jest.fn(),
}));
jest.mock('@/utils/supabase/forms', () => ({
  getDateOfVisitQuestionId: jest.fn(),
  getQuestionResponseType: jest.fn(),
}));
jest.mock('@/utils/supabase/sites', () => ({
  getSiteLinks: jest.fn(),
}));

type Calls = [string, unknown[]][];
type Rows = unknown[] | ((calls: Calls) => unknown[]);
const calls: Record<string, Calls> = {};

/** A supabase client whose every query returns the rows given for its table. */
function fakeDb(tables: Record<string, Rows>) {
  (createServerSupabase as jest.Mock).mockReturnValue({
    from(table: string) {
      const log: Calls = (calls[table] = []);
      let one = false;
      const chain: unknown = new Proxy(
        {},
        {
          get(_target, prop) {
            if (prop === 'then') {
              return (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => {
                const source = tables[table] ?? [];
                const rows = typeof source === 'function' ? source(log) : source;
                return Promise.resolve({ data: one ? (rows[0] ?? null) : rows, error: null, count: rows.length }).then(
                  resolve,
                  reject
                );
              };
            }
            return (...args: unknown[]) => {
              log.push([String(prop), args]);
              if (prop === 'single' || prop === 'maybeSingle') one = true;
              return chain;
            };
          },
        }
      );
      return chain;
    },
  });
}

// Question Qnn has id nn, so a test can name a question by its key.
const questionsByPrefix: Rows = (log) => [{ id: Number(String(log.find(([m]) => m === 'like')?.[1][1] ?? '').replace(/\D/g, '')) }];
const mine: Caller = { userId: 'me', email: null, isAdmin: false };
const admin: Caller = { userId: 'boss', email: null, isAdmin: true };

const answer = (question_id: number, obs_value: string | null, is_hidden: boolean, obs_comm: string | null = null) => ({
  question_id,
  obs_value,
  obs_comm,
  is_hidden,
  questions: { id: question_id, form_question: `Question ${question_id}`, section_id: 1, form_sections: { id: 1, title: 'S' } },
});

const site = { id: 5, namesite: 'Beaver Hills' };
const reportRow = (id: number, user_id: string, answers: unknown[]) => ({
  id,
  site_id: 5,
  user_id,
  is_active: true,
  inspection_no: `2026-00${id}`,
  inspection_date: '2026-09-01',
  created_at: '2026-09-01T10:00:00Z',
  sites_pa: site,
  answers,
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('hidden answers in reports', () => {
  const rows = [
    // someone else's report: naturalness (31), steward name (13) and a plain question (7) are hidden
    reportRow(1, 'other', [answer(31, 'Excellent', true), answer(13, null, true, 'Pat Q'), answer(7, 'secret', true), answer(8, 'open', false)]),
    // my report with the same hidden answers
    reportRow(2, 'me', [answer(31, 'Good', true), answer(7, 'mine', true)]),
  ];
  const tables = { questions: questionsByPrefix, form_responses: rows, people: [] };

  it('removes hidden answers, and the summary built from them, from a steward who does not own the report', async () => {
    fakeDb(tables);
    const [others] = (await listReports(mine, { withAnswers: true })).filter((r) => r.id === 1);
    expect(others.answers?.map((a) => a.question)).toEqual(['Question 8']);
    expect(others.naturalness).toBeNull();
    expect(others.stewardName).toBeNull();
    expect(others.naturalnessHidden).toBeUndefined();
  });

  it('shows the owner their own hidden answers, flagged', async () => {
    fakeDb(tables);
    const own = (await listReports(mine, { withAnswers: true })).find((r) => r.id === 2)!;
    expect(own.answers?.filter((a) => a.hidden).map((a) => a.question)).toEqual(['Question 7', 'Question 31']);
    expect(own.naturalness?.label).toBe('Good');
    expect(own.naturalnessHidden).toBe(true);
  });

  it('shows an admin every hidden answer, flagged', async () => {
    fakeDb(tables);
    const first = (await listReports(admin, { withAnswers: true })).find((r) => r.id === 1)!;
    expect(first.answers).toHaveLength(4);
    expect(first.naturalness?.label).toBe('Excellent');
    expect(first.stewardName).toBe('Pat Q');
    expect(first.stewardNameHidden).toBe(true);
  });

  it('applies the same rule to the bulk naturalness read of the report list', async () => {
    fakeDb({
      questions: questionsByPrefix,
      form_responses: rows.map((r) => ({ ...r, answers: undefined })),
      answers: [
        { response_id: 1, question_id: 31, obs_value: 'Excellent', obs_comm: null, is_hidden: true },
        { response_id: 2, question_id: 31, obs_value: 'Good', obs_comm: null, is_hidden: true },
      ],
      people: [],
    });
    const list = await listReports(mine);
    expect(list.find((r) => r.id === 1)!.naturalness).toBeNull();
    expect(list.find((r) => r.id === 2)!.naturalness?.label).toBe('Good');
    expect(calls.answers.find(([m]) => m === 'select')![1][0]).toContain('is_hidden');
  });
});

describe('a personal access token reads reports with no personal data (6.0.2 AT2)', () => {
  // The token's caller id is its creator, so the creator's own report must not show as "own".
  const token: Caller = { userId: 'boss', email: null, isAdmin: true, token: { id: 5, name: 'n', expiresAt: 'x' } };
  // Guest name, email, phone, steward name, emergency and non-public details, then one plain answer.
  const rows = [reportRow(1, 'boss', [answer(13, null, false, 'Pat Q'), answer(11, 'pat@example.com', false), answer(14, '780-555-0100', false), answer(12, 'Pat', false), answer(2, 'Call Sam', false), answer(83, 'gate code', false), answer(8, 'open', false)])];
  const tables = { questions: questionsByPrefix, form_responses: rows, people: [] };

  it('(6.0.2 AT2) a token gets no personal answer (name, email, phone, emergency, non-public) and isOwn is false, even on its creator report', async () => {
    fakeDb(tables);
    const [report] = await listReports(token, { withAnswers: true });
    expect(report.answers?.map((a) => a.question)).toEqual(['Question 8']);
    expect(report.isOwn).toBe(false);
  });

  it('(6.0.2 AT2) a signed-in Admin still gets the steward-name answer and isOwn on their own report', async () => {
    fakeDb(tables);
    const [report] = await listReports(admin, { withAnswers: true });
    expect(report.answers).toHaveLength(7);
    expect(report.isOwn).toBe(true);
  });
});

describe('hidden naturalness in site statistics', () => {
  const tables: Record<string, Rows> = {
    sites_pa: [{ id: 5, namesite: 'Beaver Hills', is_active: true, protected_area_id: null, ab_counties: null, protected_areas: null }],
    questions: questionsByPrefix,
    form_responses: [{ id: 1, site_id: 5, user_id: 'other', inspection_date: '2026-09-01', created_at: null }],
    answers: [{ response_id: 1, obs_value: 'Excellent', is_hidden: true }],
    site_stewards: [],
  };

  it('leaves a hidden score out of the average and trend for another steward and for no caller', async () => {
    fakeDb(tables);
    expect((await loadSites('Beaver Hills', false, { caller: mine })).sites[0].avgNaturalness).toBeNull();
    expect((await loadSites('Beaver Hills')).sites[0].avgNaturalness).toBeNull();
    const { trend } = await loadSites('Beaver Hills', false, { caller: mine });
    expect(trend.get(5)).toEqual([]);
  });

  it('counts it for an admin and for the report owner', async () => {
    fakeDb(tables);
    expect((await loadSites('Beaver Hills', false, { caller: admin })).sites[0].avgNaturalness).toBe(4);
    expect((await loadSites('Beaver Hills', false, { caller: { ...mine, userId: 'other' } })).sites[0].avgNaturalness).toBe(4);
  });

  it('(F012 AT2) counts a worded score with leading text in the site average', async () => {
    fakeDb({
      ...tables,
      answers: [{ response_id: 1, obs_value: 'Very good', is_hidden: false }],
    });
    expect((await loadSites('Beaver Hills', false, { caller: mine })).sites[0].avgNaturalness).toBe(3);
  });
});

describe('(#602) site centres in the sites list', () => {
  const site = (id: number, namesite: string, protectedAreas: unknown) => ({
    id, namesite, is_active: true, protected_area_id: protectedAreas ? id : null, ab_counties: null, protected_areas: protectedAreas,
  });
  const area = (id: number, centre_longitude: number | null, centre_latitude: number | null) => ({
    id, area_type: 'NA', hectares: 10, area_ha: null, centre_longitude, centre_latitude,
  });

  it('(#602) reads the stored centre, not the geometry, and rounds it as the map expects', async () => {
    fakeDb({
      sites_pa: [site(1, 'Alexo (NA)', area(11, -113.5512345, 53.3000049)), site(2, 'No Area', null)],
      questions: questionsByPrefix,
      form_responses: [],
      answers: [],
      site_stewards: [],
    });
    const { sites } = await loadSites();
    expect(sites.map((s) => s.center)).toEqual([[-113.55123, 53.3], null]);
    const select = calls.sites_pa.find(([method]) => method === 'select')![1][0] as string;
    expect(select).toContain('centre_longitude, centre_latitude');
    expect(select).not.toContain('geometry');
  });

  it('(#602) gives no centre when the boundary has no position', async () => {
    fakeDb({
      sites_pa: [site(1, 'Empty (NA)', area(11, null, null))],
      questions: questionsByPrefix,
      form_responses: [],
      answers: [],
      site_stewards: [],
    });
    expect((await loadSites()).sites[0].center).toBeNull();
  });
});

describe('profile counts', () => {
  it('counts only reports that still have a site, like the profile route', async () => {
    fakeDb({ person_logins: [], form_responses: [{ site_id: 5 }] });
    await getMe(mine);
    expect(calls.form_responses).toContainEqual(['not', ['site_id', 'is', null]]);
  });

  const merged = {
    people: {
      id: 7,
      display_name: 'Kept Person',
      member_no: 'SAPAA-000007',
      site_stewards: [{ site_id: 3 }, { site_id: 9 }],
      person_logins: [{ auth_user_id: 'me' }, { auth_user_id: 'merged-login' }],
    },
  };

  it('(1.0.7 AT8) a second login of a merged person sees the same person and counts both logins', async () => {
    fakeDb({ person_logins: [merged], form_responses: [{ site_id: 5 }, { site_id: 5 }, { site_id: 6 }] });
    const me = await getMe({ ...mine, userId: 'merged-login' });
    expect(me.person).toEqual({ id: 7, name: 'Kept Person' });
    expect(me.assignedSiteIds).toEqual([3, 9]);
    expect(me.stats).toEqual({ reports: 3, sites: 2 });
    expect(calls.person_logins).toContainEqual(['eq', ['auth_user_id', 'merged-login']]);
    expect(calls.form_responses).toContainEqual(['in', ['user_id', ['me', 'merged-login']]]);
  });

  it('(1.0.7 F016g) adds the reports credited to the person to the reports of the logins', async () => {
    const credited = { people: { ...merged.people, person_report_credits: [{ response_id: 41 }] } };
    fakeDb({ person_logins: [credited], form_responses: [{ site_id: 5 }, { site_id: 8 }] });
    const me = await getMe(mine);
    // the mock answers both form_responses reads with the same two rows
    expect(me.stats).toEqual({ reports: 4, sites: 2 });
    expect(calls.form_responses).toContainEqual(['in', ['id', [41]]]);
  });

  it('(1.0.7 AT1) returns the permanent member number, and none for a login with no person', async () => {
    fakeDb({ person_logins: [merged], form_responses: [] });
    expect((await getMe(mine)).memberNo).toBe('SAPAA-000007');
    fakeDb({ person_logins: [], form_responses: [] });
    const alone = await getMe(mine);
    expect(alone.memberNo).toBeNull();
    expect(alone.person).toBeNull();
    expect(calls.form_responses).toContainEqual(['in', ['user_id', ['me']]]);
  });
});

describe('inspection history', () => {
  const row = (id: number, archived: string | null, active: boolean | null) => ({
    id,
    site_id: 5,
    inspection_date: '2026-09-01',
    created_at: null,
    sites_pa: { id: 5, namesite: 'Beaver Hills', archived_at: archived, is_active: active },
  });

  it('lists reports on archived or deactivated sites without opening them', async () => {
    fakeDb({ form_responses: [row(1, null, true), row(2, '2026-01-01', true), row(3, null, false)] });
    const page = await getInspectionHistory(mine, null, null);
    expect(page.items.map((i) => i.canOpen)).toEqual([true, false, false]);
    expect(page.items[1].siteArchived).toBe(true);
    expect(page.items[2].siteInactive).toBe(true);
    expect(page).toMatchObject({ page: 1, pageSize: 10, total: 3 });
    expect(calls.form_responses).toContainEqual(['not', ['site_id', 'is', null]]);
    expect(calls.form_responses).toContainEqual(['in', ['user_id', ['me']]]);
  });

  it('reads another steward through people.id and rejects ids that are not numbers', async () => {
    fakeDb({ people: [{ person_logins: [{ auth_user_id: 'them' }] }], form_responses: [] });
    await getInspectionHistory(mine, '12', '2');
    expect(calls.form_responses).toContainEqual(['in', ['user_id', ['them']]]);
    expect(calls.form_responses).toContainEqual(['range', [10, 19]]);
    await expect(getInspectionHistory(mine, 'x', null)).rejects.toMatchObject({ status: 404 });
  });

  it('returns an empty history for a person with no login', async () => {
    fakeDb({ people: [{ person_logins: [] }] });
    expect(await getInspectionHistory(mine, '12', null)).toEqual({ items: [], page: 1, pageSize: 10, total: 0 });
  });

  it('(1.0.7 AT8) covers the reports of every login of the signed-in person', async () => {
    fakeDb({
      person_logins: [{ people: { person_logins: [{ auth_user_id: 'me' }, { auth_user_id: 'my-old-login' }] } }],
      form_responses: [row(1, null, true), row(2, null, true)],
    });
    const page = await getInspectionHistory(mine, null, null);
    expect(calls.form_responses).toContainEqual(['in', ['user_id', ['me', 'my-old-login']]]);
    expect(page.total).toBe(2);
  });

  it('(1.0.7 R-F5) counts a report credited to a person with no login, without an empty user_id.in.()', async () => {
    fakeDb({ people: [{ person_logins: [], person_report_credits: [{ response_id: 31 }] }], form_responses: [row(31, null, true)] });
    const page = await getInspectionHistory(mine, '12', null);
    expect(page.total).toBe(1);
    expect(page.items.map((i) => i.id)).toEqual([31]);
    expect(calls.form_responses).toContainEqual(['in', ['id', [31]]]);
    expect(calls.form_responses.some(([m]) => m === 'or')).toBe(false);
  });

  it('(1.0.7 R-F5) puts credited reports in the same sort and count as the login reports, past page 1', async () => {
    fakeDb({
      person_logins: [{ people: { person_logins: [{ auth_user_id: 'me' }], person_report_credits: [{ response_id: 31 }] } }],
      form_responses: [row(31, null, true)],
    });
    const page = await getInspectionHistory(mine, null, '2');
    expect(calls.form_responses).toContainEqual(['or', ['user_id.in.(me),id.in.(31)']]);
    expect(calls.form_responses).toContainEqual(['range', [10, 19]]);
    expect(calls.form_responses).toContainEqual(['order', ['inspection_date', { ascending: false, nullsFirst: false }]]);
    expect(page.items.map((i) => i.id)).toEqual([31]);
    expect(page).toMatchObject({ page: 2, total: 1 });
  });

  it('(1.0.7 AT8) covers every login of a person read by people.id', async () => {
    fakeDb({ people: [{ person_logins: [{ auth_user_id: 'a' }, { auth_user_id: 'b' }] }], form_responses: [] });
    await getInspectionHistory(mine, '12', null);
    expect(calls.form_responses).toContainEqual(['in', ['user_id', ['a', 'b']]]);
  });
});

describe('report submitter', () => {
  const tables = (logins: unknown[]) => ({
    questions: questionsByPrefix,
    form_responses: [reportRow(1, 'merged-login', [])],
    answers: [],
    person_logins: logins,
  });

  it('(1.0.7 AT2) shows the kept person for a report from a merged-in login', async () => {
    fakeDb(tables([{ auth_user_id: 'merged-login', people: { id: 7, display_name: 'Kept Person' } }]));
    const [report] = await listReports(mine);
    expect(report.submittedBy).toEqual({ id: 7, name: 'Kept Person' });
    expect(calls.person_logins).toContainEqual(['in', ['auth_user_id', ['merged-login']]]);
  });

  it('(1.0.7 AT2) shows no submitter for a login that is linked to no person', async () => {
    fakeDb(tables([]));
    const [report] = await listReports(mine);
    expect(report.submittedBy).toBeNull();
  });
});

describe('naturalness in the report list (F012, #476)', () => {
  const clientReports = [
    { ...reportRow(23, 'other', []), inspection_no: '2026-023', sites_pa: { id: 5, namesite: 'Burtonsville Island NA' } },
    { ...reportRow(24, 'other', []), inspection_no: '2026-024', sites_pa: { id: 6, namesite: 'Sheep Creek NA' } },
  ];
  const bulkAnswer = (response_id: number, obs_value: string | null) => ({
    response_id,
    question_id: 31,
    obs_value,
    obs_comm: null,
    is_hidden: false,
  });

  it('(F012 AT1) shows score 4 for the Burtonsville Island and Sheep Creek reports from the client email', async () => {
    fakeDb({
      questions: questionsByPrefix,
      form_responses: clientReports,
      answers: [bulkAnswer(23, '4 = Great'), bulkAnswer(24, 'Great')],
    });
    const list = await listReports(mine);
    expect(list.find((report) => report.id === 23)!.naturalness).toEqual({ score: 4, label: '4 = Great' });
    expect(list.find((report) => report.id === 24)!.naturalness).toEqual({ score: 4, label: 'Great' });
  });

  it('(F012 AT3) gives the empty state for a missing, invalid or out-of-range score', async () => {
    fakeDb({
      questions: questionsByPrefix,
      form_responses: [23, 24, 25, 26].map((id) => reportRow(id, 'other', [])),
      answers: [bulkAnswer(23, '0 = Poor'), bulkAnswer(24, 'n/a'), bulkAnswer(25, '44')],
    });
    const list = await listReports(mine);
    expect(list.map((report) => report.naturalness)).toEqual([null, null, null, null]);
  });

  it('(F012 AT3) gives the empty state for a malformed or contradictory combined score', async () => {
    fakeDb({
      questions: questionsByPrefix,
      form_responses: [23, 24].map((id) => reportRow(id, 'other', [])),
      answers: [bulkAnswer(23, '4Great'), bulkAnswer(24, '2 = Great')],
    });
    const list = await listReports(mine);
    expect(list.map((report) => report.naturalness)).toEqual([null, null]);
  });

  it('(F012 AT4) keeps each score when the answer read returns more than one page', async () => {
    const filler = Array.from({ length: 1000 }, (_, index) => bulkAnswer(9000 + index, 'Good'));
    let answerPages = 0;
    const answerPage: Rows = (log) => {
      answerPages++;
      const range = log.filter(([method]) => method === 'range').at(-1)?.[1] as unknown as [number, number] | undefined;
      const [from, to] = range ?? [0, 1000];
      return [...filler, bulkAnswer(23, '4 = Great'), bulkAnswer(24, 'Great')].slice(from, to + 1);
    };
    fakeDb({ questions: questionsByPrefix, form_responses: clientReports, answers: answerPage });

    const list = await listReports(mine);
    expect(list.find((report) => report.id === 23)!.naturalness?.score).toBe(4);
    expect(list.find((report) => report.id === 24)!.naturalness?.score).toBe(4);
    expect(answerPages).toBe(2);
  });

  it('(F012 AT4) keeps a valid score when a duplicate naturalness row is invalid', async () => {
    fakeDb({
      questions: questionsByPrefix,
      form_responses: [reportRow(23, 'other', [])],
      answers: [bulkAnswer(23, '4 = Great'), bulkAnswer(23, '')],
    });
    const [report] = await listReports(mine);
    expect(report.naturalness).toEqual({ score: 4, label: '4 = Great' });
  });

  it('(F012 AT2) selects the same duplicate naturalness answer in the list and the detail', async () => {
    const duplicates = [
      { ...answer(31, '4 = Great', false), id: 10 },
      { ...answer(31, 'Good', false), id: 11 },
    ];

    // The detail receives the rows in the opposite order. Answer id order picks the same row.
    fakeDb({
      questions: questionsByPrefix,
      form_responses: [reportRow(23, 'other', [...duplicates].reverse())],
      answers: [],
    });
    const detail = await getReport(mine, '23');
    expect(detail.naturalness).toEqual({ score: 3, label: 'Good' });
    expect(calls.form_responses).toContainEqual(['order', ['id', { referencedTable: 'answers' }]]);

    fakeDb({
      questions: questionsByPrefix,
      form_responses: clientReports,
      answers: duplicates.map((row) => ({
        id: row.id,
        response_id: 23,
        question_id: 31,
        obs_value: row.obs_value,
        obs_comm: null,
        is_hidden: false,
      })),
    });
    const list = await listReports(mine);
    expect(list.find((report) => report.id === 23)!.naturalness).toEqual({ score: 3, label: 'Good' });
    expect(calls.answers).toContainEqual(['order', ['id']]);
  });

  it.each([
    [
      'an empty hidden duplicate before the score',
      [
        { ...answer(31, null, true), id: 10 },
        { ...answer(31, '4 = Great', false), id: 11 },
      ],
    ],
    [
      'an empty hidden duplicate after the score',
      [
        { ...answer(31, '4 = Great', false), id: 10 },
        { ...answer(31, null, true), id: 11 },
      ],
    ],
  ])('(F012 AT4) takes the hidden flag from the row that supplies the score, with %s', async (_name, rows) => {
    fakeDb({
      questions: questionsByPrefix,
      form_responses: [reportRow(23, 'other', rows)],
      answers: [],
    });
    const [report] = await listReports(admin, { withAnswers: true });
    expect(report.naturalness).toEqual({ score: 4, label: '4 = Great' });
    expect(report.naturalnessHidden).toBeUndefined();
  });
});

describe('writing reports', () => {
  const question = (id: number, question_type: string, is_required = false) => ({
    id,
    question_type,
    is_required,
    form_question: `Question ${id}`,
    question_options: [],
  });
  const form = [question(21, 'date', true), question(5, 'text'), question(6, 'image')];

  /** The offset of Edmonton at an instant, in milliseconds, from the timezone data of the runtime. */
  const edmontonOffset = (instant: number) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Edmonton',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(instant));
    const field = (type: string) => Number(parts.find((part) => part.type === type)?.value);
    const shownAsUtc = Date.UTC(field('year'), field('month') - 1, field('day'), field('hour'), field('minute'), field('second'));
    return shownAsUtc - Math.floor(instant / 1000) * 1000;
  };

  /**
   * The UTC instant of an Edmonton wall-clock time. A fixed offset would break when newer timezone
   * data changes the day that daylight saving ends, which is what this boundary test sits on.
   */
  const edmontonInstant = (wallClock: string) => {
    const wallClockAsUtc = Date.parse(`${wallClock}Z`);
    // The offset can change between the first guess and the answer, so correct it once more.
    const guess = wallClockAsUtc - edmontonOffset(wallClockAsUtc);
    return new Date(wallClockAsUtc - edmontonOffset(guess));
  };

  beforeEach(() => {
    (formsQueries.getDateOfVisitQuestionId as jest.Mock).mockResolvedValue(21);
    (reportsQueries.completeSiteInspectionSubmission as jest.Mock).mockResolvedValue({ inspectionNo: '2026-009' });
    (formsQueries.getQuestionResponseType as jest.Mock).mockResolvedValue([
      { question_id: 21, obs_value: 1, obs_comm: 0 },
      { question_id: 5, obs_value: 0, obs_comm: 1 },
    ]);
  });

  afterEach(() => jest.useRealTimers());

  it('createReport saves is_hidden for hidden questions and an empty marker for a hidden image question', async () => {
    fakeDb({ sites_pa: [site], questions: form, form_responses: [{ inspection_no: '2026-009' }] });
    (reportsQueries.addSiteInspectionReport as jest.Mock).mockResolvedValue({ id: 9 });
    await createReport({ siteSlug: 'Beaver Hills', answers: { 21: '2026-10-01', 5: 'hello' }, hidden: [5, 6, 999] });
    const rows = (reportsQueries.uploadSiteInspectionAnswers as jest.Mock).mock.calls[0][0];
    expect(rows).toEqual([
      { response_id: 9, question_id: 5, obs_value: null, obs_comm: 'hello', is_hidden: true },
      { response_id: 9, question_id: 21, obs_value: '2026-10-01', obs_comm: null, is_hidden: false },
      { response_id: 9, question_id: 6, obs_value: null, obs_comm: null, is_hidden: true },
    ]);
    expect(reportsQueries.completeSiteInspectionSubmission).toHaveBeenCalledWith(9);
    expect((reportsQueries.completeSiteInspectionSubmission as jest.Mock).mock.invocationCallOrder[0])
      .toBeGreaterThan((reportsQueries.uploadSiteInspectionAnswers as jest.Mock).mock.invocationCallOrder[0]);
  });

  it('rolls back a failed report without publishing it (1.0.5 AT1 failure)', async () => {
    fakeDb({ sites_pa: [site], questions: form });
    (reportsQueries.addSiteInspectionReport as jest.Mock).mockResolvedValue({ id: 9 });
    (reportsQueries.uploadSiteInspectionAnswers as jest.Mock).mockRejectedValueOnce(new Error('Save failed'));
    (reportsQueries.rollbackSiteInspectionSubmission as jest.Mock).mockResolvedValue(undefined);

    await expect(createReport({ siteSlug: 'Beaver Hills', answers: { 21: '2026-10-01', 5: 'hello' } }))
      .rejects.toThrow('Save failed');
    expect(reportsQueries.completeSiteInspectionSubmission).not.toHaveBeenCalled();
    expect(reportsQueries.rollbackSiteInspectionSubmission).toHaveBeenCalledWith(9);
  });

  it('createReport refuses a malformed hidden list', async () => {
    fakeDb({ sites_pa: [site], questions: form });
    await expect(
      createReport({ siteSlug: 'Beaver Hills', answers: { 21: '2026-10-01' }, hidden: ['5'] })
    ).rejects.toMatchObject({ status: 400 });
    expect(reportsQueries.addSiteInspectionReport).not.toHaveBeenCalled();
  });

  it('createReport refuses a visit date in the future (#420)', async () => {
    fakeDb({ sites_pa: [site], questions: form });
    await expect(
      createReport({ siteSlug: 'Beaver Hills', answers: { 21: '2099-01-01', 5: 'hello' } })
    ).rejects.toMatchObject({ status: 400, message: 'The date of visit cannot be in the future.' });
    expect(reportsQueries.addSiteInspectionReport).not.toHaveBeenCalled();
  });

  it('updateReport refuses a visit date in the future (#420)', async () => {
    fakeDb({ questions: form, answers: [] });
    (reportsQueries.requireReportWriter as jest.Mock).mockResolvedValue({});
    await expect(
      updateReport('42', { answers: { 21: '2099-01-01', 5: 'hello' } })
    ).rejects.toMatchObject({ status: 400, message: 'The date of visit cannot be in the future.' });
    expect(reportsQueries.updateSiteInspectionAnswers).not.toHaveBeenCalled();
  });

  it('createReport uses the Edmonton day at the midnight boundary (#420)', async () => {
    // One second before Nov 7 starts in Edmonton, taken from the timezone data Node runs with.
    jest.useFakeTimers().setSystemTime(new Date(edmontonInstant('2026-11-07T00:00:00').getTime() - 1000));
    fakeDb({ sites_pa: [site], questions: form, form_responses: [{ inspection_no: '2026-009' }] });
    (reportsQueries.addSiteInspectionReport as jest.Mock).mockResolvedValue({ id: 9 });

    await expect(createReport({ siteSlug: 'Beaver Hills', answers: { 21: '2026-11-06', 5: 'hello' } })).resolves.toEqual({
      id: 9,
      inspectionNo: '2026-009',
    });
    await expect(createReport({ siteSlug: 'Beaver Hills', answers: { 21: '2026-11-07', 5: 'hello' } })).rejects.toMatchObject({
      status: 400,
      message: 'The date of visit cannot be in the future.',
    });
  });

  it('updateReport uses the Edmonton day at the midnight boundary (#420)', async () => {
    // One second before Nov 7 starts in Edmonton, taken from the timezone data Node runs with.
    jest.useFakeTimers().setSystemTime(new Date(edmontonInstant('2026-11-07T00:00:00').getTime() - 1000));
    fakeDb({ questions: form, answers: [] });
    (reportsQueries.requireReportWriter as jest.Mock).mockResolvedValue({});
    (reportsQueries.updateSiteInspectionAnswers as jest.Mock).mockResolvedValue(undefined);

    await expect(updateReport('42', { answers: { 21: '2026-11-06', 5: 'hello' } })).resolves.toEqual({ id: 42 });
    await expect(updateReport('42', { answers: { 21: '2026-11-07', 5: 'hello' } })).rejects.toMatchObject({
      status: 400,
      message: 'The date of visit cannot be in the future.',
    });
  });

  it('accepts the new Edmonton day at the midnight boundary (#420)', async () => {
    jest.useFakeTimers().setSystemTime(edmontonInstant('2026-11-07T00:00:00')); // 00:00 on Nov 7 in Edmonton
    fakeDb({ sites_pa: [site], questions: form, form_responses: [{ inspection_no: '2026-009' }] });
    (reportsQueries.addSiteInspectionReport as jest.Mock).mockResolvedValue({ id: 9 });

    await expect(createReport({ siteSlug: 'Beaver Hills', answers: { 21: '2026-11-07', 5: 'hello' } })).resolves.toEqual({
      id: 9,
      inspectionNo: '2026-009',
    });
  });

  it('updateReport replaces the answers, keeps hidden flags and keeps answers of questions off the form', async () => {
    fakeDb({
      questions: form,
      answers: [
        { question_id: 77, obs_value: 'old', obs_comm: null, is_hidden: true },
        { question_id: 5, obs_value: null, obs_comm: 'before', is_hidden: false },
      ],
    });
    (reportsQueries.requireReportWriter as jest.Mock).mockResolvedValue({});
    await updateReport('42', { answers: { 21: '2026-10-02', 5: 'after' }, hidden: [5] });
    expect(reportsQueries.requireReportWriter).toHaveBeenCalledWith(42);
    expect(reportsQueries.updateSiteInspectionAnswers).toHaveBeenCalledWith(
      42,
      [
        { question_id: 5, obs_value: null, obs_comm: 'after', is_hidden: true },
        { question_id: 21, obs_value: '2026-10-02', obs_comm: null, is_hidden: false },
        { question_id: 77, obs_value: 'old', obs_comm: null, is_hidden: true },
      ],
      '2026-10-02'
    );
  });

  it('updateReport answers 403 for someone who is neither the owner nor an admin, and writes nothing', async () => {
    fakeDb({ questions: form });
    (reportsQueries.requireReportWriter as jest.Mock).mockRejectedValue(new Error('You are not allowed to change this report.'));
    await expect(updateReport('42', { answers: {} })).rejects.toEqual(expect.any(HttpError));
    await expect(updateReport('42', { answers: {} })).rejects.toMatchObject({ status: 403 });
    await expect(updateReport('nope', { answers: {} })).rejects.toMatchObject({ status: 404 });
    expect(reportsQueries.updateSiteInspectionAnswers).not.toHaveBeenCalled();
  });

  it('updateReport turns the server-side required check into a 400', async () => {
    fakeDb({ questions: form, answers: [] });
    (reportsQueries.requireReportWriter as jest.Mock).mockResolvedValue({});
    (reportsQueries.updateSiteInspectionAnswers as jest.Mock).mockRejectedValue(new Error('Required questions are missing: Q1'));
    await expect(updateReport('42', { answers: { 21: '2026-10-02' } })).rejects.toMatchObject({ status: 400 });
  });

  it('(GL-04 AT1, GL-09 AT1) lets an admin correct incomplete history without supplying a new visit date', async () => {
    fakeDb({ questions: form, answers: [{ question_id: 77, obs_value: 'historic', obs_comm: null, is_hidden: false }] });
    (reportsQueries.requireReportWriter as jest.Mock).mockResolvedValue({ isAdmin: true });
    (reportsQueries.updateSiteInspectionAnswers as jest.Mock).mockResolvedValue(null);
    await updateReport('42', { answers: { 5: 'corrected@example.com' } });
    expect(reportsQueries.updateSiteInspectionAnswers).toHaveBeenCalledWith(42, [
      { question_id: 5, obs_value: null, obs_comm: 'corrected@example.com', is_hidden: false },
      { question_id: 77, obs_value: 'historic', obs_comm: null, is_hidden: false },
    ], '');
  });

  it('(GL-04 AT1) keeps required fields for a steward edit and a new report', async () => {
    fakeDb({ sites_pa: [site], questions: form });
    (reportsQueries.requireReportWriter as jest.Mock).mockResolvedValue({ isAdmin: false });
    await expect(updateReport('42', { answers: { 5: 'hello' } })).rejects.toMatchObject({ status: 400 });
    await expect(createReport({ siteSlug: 'Beaver Hills', answers: { 5: 'hello' } })).rejects.toMatchObject({ status: 400 });
    expect(reportsQueries.updateSiteInspectionAnswers).not.toHaveBeenCalled();
    expect(reportsQueries.addSiteInspectionReport).not.toHaveBeenCalled();
  });

  it('(GL-04 AT1) rejects malformed dates even for an admin', async () => {
    fakeDb({ questions: form });
    (reportsQueries.requireReportWriter as jest.Mock).mockResolvedValue({ isAdmin: true });
    await expect(updateReport('42', { answers: { 21: '2023-02-30' } })).rejects.toMatchObject({ status: 400 });
    expect(reportsQueries.updateSiteInspectionAnswers).not.toHaveBeenCalled();
  });

  it('getReportAnswers splits the Other text out and passes the hidden ids', async () => {
    (reportsQueries.getFormResponseById as jest.Mock).mockResolvedValue({ 5: 'hi', 8: ['Other'], '8_comm': 'moss' });
    (reportsQueries.getHiddenQuestionIdsByResponseId as jest.Mock).mockResolvedValue([5, 6]);
    expect(await getReportAnswers('42')).toEqual({ answers: { 5: 'hi', 8: ['Other'] }, comments: { 8: 'moss' }, hidden: [5, 6] });
    (reportsQueries.getFormResponseById as jest.Mock).mockRejectedValue(new Error('You are not allowed to view this report.'));
    await expect(getReportAnswers('42')).rejects.toMatchObject({ status: 403 });
  });
});

describe('inspections retained after site deactivation (2.0.3 AT4)', () => {
  const siteActiveFilter = ['or', ['is_active.eq.true,is_active.is.null', { referencedTable: 'sites_pa' }]];
  const retainedReport = {
    ...reportRow(1, 'other', [answer(7, 'private', true), answer(8, 'retained', false)]),
    sites_pa: { ...site, is_active: false },
  };

  it('(2.0.3 AT4 success) opens an active inspection by ID for a steward and filters hidden answers', async () => {
    fakeDb({ questions: questionsByPrefix, form_responses: [retainedReport] });

    await expect(getReport(mine, '1')).resolves.toMatchObject({
      id: 1,
      isOwn: false,
      answers: [expect.objectContaining({ value: 'retained' })],
    });
    expect(calls.form_responses).toContainEqual(['eq', ['id', 1]]);
    expect(calls.form_responses).toContainEqual(['eq', ['is_active', true]]);
    expect(calls.form_responses).toContainEqual(['is', ['archived_at', null]]);
    expect(calls.form_responses).toContainEqual(['is', ['sites_pa.archived_at', null]]);
    expect(calls.form_responses).not.toContainEqual(siteActiveFilter);
  });

  it('(2.0.3 AT4 failure) returns 404 when no active, unarchived inspection matches', async () => {
    fakeDb({ questions: questionsByPrefix, form_responses: [] });
    await expect(getReport(mine, '1')).rejects.toMatchObject({ status: 404 });
  });

  it('(2.0.3 AT4) keeps the active-site filter for report lists and default token reads', async () => {
    fakeDb({ questions: questionsByPrefix, form_responses: [] });
    await expect(listReports(mine)).resolves.toEqual([]);
    expect(calls.form_responses).toContainEqual(siteActiveFilter);

    const token = { id: 1, name: 'Export', expiresAt: '2026-12-31' };
    await expect(getReport({ ...admin, token }, '1')).rejects.toMatchObject({ status: 404 });
    expect(calls.form_responses).toContainEqual(siteActiveFilter);
  });
});

describe('opening a disabled report from data quality (F006a)', () => {
  const activeFilter = () => (calls.form_responses ?? []).some(([method, args]) => method === 'eq' && args[0] === 'is_active');

  it('reads a disabled report when an admin asks with includeInactive', async () => {
    fakeDb({ questions: questionsByPrefix, form_responses: [{ ...reportRow(1, 'other', []), is_active: false }], people: [] });
    const report = await getReport(admin, '1', true);
    expect(report.isActive).toBe(false);
    expect(activeFilter()).toBe(false);
  });

  it('keeps disabled reports out by default', async () => {
    fakeDb({ questions: questionsByPrefix, form_responses: [reportRow(1, 'other', [])], people: [] });
    await getReport(admin, '1');
    expect(activeFilter()).toBe(true);
  });
});
