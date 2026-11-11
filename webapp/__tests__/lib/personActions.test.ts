/**
 * @jest-environment node
 */
// US 1.0.7 (F016): the admin person-management server actions, with Supabase mocked.
// The database behaviour itself is tested on a real local Supabase in __tests__/db/person-identity.test.ts.
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import {
  assignReportsByEmail,
  countReportsByEmail,
  detachLogin,
  findDuplicates,
  getPerson,
  listPeople,
  mergePeople,
  undoIdentityAction,
} from '@/utils/person-actions';

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));

type Log = [string, unknown[]][];
type Rows = unknown[] | ((log: Log) => unknown[]);

const ADMIN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const LOGIN = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const NOT_ADMIN = 'Only admins can manage people.';
const SAVE_FAILED = 'The change could not be saved.';
const REASON_ERROR = 'Give a reason of at most 500 characters.';

const rpc = jest.fn();
const listUsers = jest.fn();
const calls: Record<string, Log[]> = {};
let tables: Record<string, Rows> = {};

/** A service-role client whose every query resolves to the rows given for its table. */
function service() {
  return {
    rpc,
    auth: { admin: { listUsers } },
    from(table: string) {
      const log: Log = [];
      (calls[table] ??= []).push(log);
      let one = false;
      const chain: unknown = new Proxy(
        {},
        {
          get(_target, prop) {
            if (prop === 'then') {
              return (resolve: (value: unknown) => unknown, reject: (error: unknown) => unknown) => {
                const source = tables[table] ?? [];
                const rows = typeof source === 'function' ? source(log) : source;
                return Promise.resolve({ data: one ? (rows[0] ?? null) : rows, error: null }).then(resolve, reject);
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
  };
}

function signIn(role: string | null, approved = true) {
  const user = role === null ? null : { id: ADMIN_ID, app_metadata: { role, authenticated: approved } };
  (createClient as jest.Mock).mockResolvedValue({
    auth: { getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }) },
  });
}

const person = (id: number, name: string, extra: Record<string, unknown> = {}) => ({
  id,
  member_no: `SAPAA-${String(id).padStart(6, '0')}`,
  display_name: name,
  auth_user_id: null,
  activity_points: 0,
  merged_into: null,
  created_at: '2026-01-01T00:00:00Z',
  skills: [],
  focus_areas: [],
  socials: null,
  person_logins: [],
  site_stewards: [],
  ...extra,
});

const PEOPLE = [
  person(1, 'Ann Lee', {
    auth_user_id: 'u1',
    activity_points: 5,
    skills: ['Bird ID'],
    focus_areas: ['Wetlands'],
    socials: { email: 'ann@home.test' },
    person_logins: [{ auth_user_id: 'u3' }, { auth_user_id: 'u1' }],
    site_stewards: [{ site_id: 10, sites_pa: { namesite: 'Elk Island' } }],
  }),
  person(2, '  ann   LEE ', { auth_user_id: 'u2', person_logins: [{ auth_user_id: 'u2' }] }),
  person(3, 'Bob Old', { merged_into: 1 }),
  person(4, 'Cara Moss', { socials: { email: 'ANN@home.test ' } }),
  person(5, 'Dan Fir', { socials: { email: 'u2mail@x.test' } }),
];

const USERS = [
  { id: 'u1', email: 'ann@sapaa.test', app_metadata: { role: 'admin', authenticated: true }, last_sign_in_at: '2026-11-01T00:00:00Z' },
  { id: 'u2', email: 'u2mail@x.test', app_metadata: { role: 'steward', authenticated: true } },
  { id: 'u3', email: 'old-ann@x.test', app_metadata: { role: 'steward', authenticated: false } },
  { id: ADMIN_ID, email: 'boss@sapaa.test', app_metadata: { role: 'admin', authenticated: true } },
];

const REPORTS = [{ user_id: 'u1' }, { user_id: 'u1' }, { user_id: 'u3' }, { user_id: 'u2' }];

beforeEach(() => {
  jest.clearAllMocks();
  for (const key of Object.keys(calls)) delete calls[key];
  (createServerSupabase as jest.Mock).mockImplementation(service);
  listUsers.mockResolvedValue({ data: { users: USERS }, error: null });
  tables = { people: PEOPLE, form_responses: REPORTS, person_identity_log: [] };
  signIn('admin');
});

describe('listPeople', () => {
  it('(1.0.7 AT7) gives nothing to a steward or an unapproved admin and reads nothing', async () => {
    signIn('steward');
    expect(await listPeople()).toEqual([]);
    signIn('admin', false);
    expect(await listPeople()).toEqual([]);
    signIn(null);
    expect(await listPeople()).toEqual([]);
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it('(1.0.7 AT1) lists active people by name with member number, logins and counts over all logins', async () => {
    const people = await listPeople();

    expect(people.map((p) => p.id)).toEqual([2, 1, 4, 5]);
    const ann = people.find((p) => p.id === 1)!;
    expect(ann).toMatchObject({
      memberNo: 'SAPAA-000001',
      contactEmail: 'ann@home.test',
      stewardSiteCount: 1,
      reportCount: 3,
      activityPoints: 0, // live points (1.0.7 R-F6): these reports have no site, so none; the stored column (5) is not used
      mergedInto: null,
    });
    expect(ann.logins).toEqual([
      { authUserId: 'u1', email: 'ann@sapaa.test', approved: true, role: 'admin', primary: true, lastSignInAt: '2026-11-01T00:00:00Z' },
      { authUserId: 'u3', email: 'old-ann@x.test', approved: false, role: 'steward', primary: false, lastSignInAt: null },
    ]);
    expect(calls.form_responses[0]).toContainEqual(['is', ['archived_at', null]]);
  });

  it('(1.0.7 AT1) finds a person by any login email, by member number and by name', async () => {
    expect((await listPeople('OLD-ANN@')).map((p) => p.id)).toEqual([1]);
    expect((await listPeople('sapaa-000002')).map((p) => p.id)).toEqual([2]);
    expect((await listPeople(' cara ')).map((p) => p.id)).toEqual([4]);
    expect(await listPeople('nobody-matches')).toEqual([]);
  });

  it('(1.0.7 AT2) hides a merged person unless asked, and then shows whom they were merged into', async () => {
    expect(await listPeople('bob')).toEqual([]);
    const [bob] = await listPeople('bob', true);
    expect(bob.mergedInto).toEqual({ id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee' });
  });

  it('reads every page of logins', async () => {
    const page = Array.from({ length: 1000 }, (_, i) => ({ id: `x${i}`, email: null, app_metadata: {} }));
    listUsers.mockResolvedValueOnce({ data: { users: page }, error: null }).mockResolvedValueOnce({ data: { users: USERS }, error: null });

    const people = await listPeople();

    expect(listUsers).toHaveBeenNthCalledWith(1, { page: 1, perPage: 1000 });
    expect(listUsers).toHaveBeenNthCalledWith(2, { page: 2, perPage: 1000 });
    expect(people.find((p) => p.id === 1)!.logins[0].email).toBe('ann@sapaa.test');
  });
});

describe('findDuplicates', () => {
  it('(1.0.7 AT3) pairs the same name and the same email, and merges nothing', async () => {
    const pairs = await findDuplicates();

    const found = pairs.map((pair) => [pair.a.id, pair.b.id, pair.reasons]);
    expect(found).toEqual(
      expect.arrayContaining([
        [2, 1, ['Same name']],
        [1, 4, ['Same contact email']],
        [2, 5, ['Contact email matches a login email']],
      ])
    );
    expect(found).toHaveLength(3);
    expect(rpc).not.toHaveBeenCalled();
    expect(calls.person_identity_log).toBeUndefined();
  });

  it('(1.0.7 AT3) never suggests a merged person, and gives a steward nothing', async () => {
    tables.people = [person(1, 'Ann Lee'), person(3, 'Ann Lee', { merged_into: 1 })];
    expect(await findDuplicates()).toEqual([]);
    signIn('steward');
    expect(await findDuplicates()).toEqual([]);
  });
});

describe('getPerson', () => {
  const entry = (id: number, action: string, extra: Record<string, unknown> = {}) => ({
    id,
    action,
    person_id: 1,
    other_person_id: null,
    undoes: null,
    moved: {},
    reason: 'Same volunteer',
    actor: ADMIN_ID,
    created_at: `2026-11-0${id - 10}T00:00:00Z`,
    undone_at: null,
    ...extra,
  });
  const HISTORY = [
    entry(14, 'undo', { other_person_id: 6, undoes: 11 }),
    entry(13, 'assign_reports', { moved: { report_ids: [1, 2, 3], email: 'x@y.test', login: 'u1' } }),
    entry(12, 'merge', {
      other_person_id: 3,
      moved: { logins: ['u3', 'u9'], site_ids: [10], activity_points: 5, socials_moved: false },
    }),
    entry(11, 'detach_login', { other_person_id: 6, moved: { logins: ['u4'] }, undone_at: '2026-11-04T00:00:00Z' }),
  ];
  // The second log read asks for open entries only (neq undo, undone_at null).
  const logTable = (history: unknown[]) => (log: Log) =>
    log.some(([method]) => method === 'neq')
      ? history.filter((e) => (e as { action: string }).action !== 'undo' && !(e as { undone_at: string | null }).undone_at)
      : history;

  it('(1.0.7 AT7) gives nothing to a steward, or for an id that is not a person', async () => {
    signIn('steward');
    expect(await getPerson(1)).toBeNull();
    signIn('admin');
    expect(await getPerson(0)).toBeNull();
    expect(await getPerson(99)).toBeNull();
  });

  it('(1.0.7 AT2) returns profile fields, sites, the people merged in and the counts over all logins', async () => {
    const detail = (await getPerson(1))!;

    expect(detail).toMatchObject({
      id: 1,
      memberNo: 'SAPAA-000001',
      skills: ['Bird ID'],
      focusAreas: ['Wetlands'],
      stewardSites: [{ siteId: 10, name: 'Elk Island' }],
      mergedFrom: [{ id: 3, memberNo: 'SAPAA-000003', displayName: 'Bob Old' }],
      reportCount: 3,
      history: [],
    });
    expect(calls.form_responses[0]).toContainEqual(['in', ['user_id', ['u3', 'u1']]]);
  });

  it('(1.0.7 AT7) shows who, when, why and what moved, newest first', async () => {
    tables.person_identity_log = logTable(HISTORY);

    const { history } = (await getPerson(1))!;

    expect(history.map((h) => [h.id, h.summary])).toEqual([
      [14, 'Undid #11'],
      [13, '3 reports (typed email x@y.test)'],
      [12, '2 logins, 1 steward site, 5 points'],
      [11, '1 login'],
    ]);
    expect(history[2]).toMatchObject({
      action: 'merge',
      person: { id: 1, memberNo: 'SAPAA-000001', displayName: 'Ann Lee' },
      otherPerson: { id: 3, memberNo: 'SAPAA-000003', displayName: 'Bob Old' },
      reason: 'Same volunteer',
      actorEmail: 'boss@sapaa.test',
      createdAt: '2026-11-02T00:00:00Z',
    });
    expect(history[0].otherPerson).toEqual({ id: 6, memberNo: '', displayName: 'Unknown person' });
    expect(calls.person_identity_log[0]).toContainEqual(['or', ['person_id.eq.1,other_person_id.eq.1']]);
  });

  it('(1.0.7 MA-connect) names the person behind the actor login, and leaves it null for a login with no person', async () => {
    tables.person_identity_log = logTable(HISTORY);
    tables.person_logins = [{ auth_user_id: ADMIN_ID, people: { id: 9, member_no: 'SAPAA-000009', display_name: 'Boss Lee', merged_into: null } }];
    const { history } = (await getPerson(1))!;
    expect(history[2]).toMatchObject({ actorEmail: 'boss@sapaa.test', actorLabel: 'Boss Lee · SAPAA-000009' });
    tables.person_logins = [];
    expect((await getPerson(1))!.history[2]).toMatchObject({ actorEmail: 'boss@sapaa.test', actorLabel: null });
  });

  it('(1.0.7 AT4) can undo only the latest open change, like the database', async () => {
    tables.person_identity_log = logTable(HISTORY);

    const { history } = (await getPerson(1))!;

    // 14 is an undo, 13 is the latest change, 12 has a later change (13), 11 was undone.
    expect(history.map((h) => [h.id, h.canUndo])).toEqual([
      [14, false],
      [13, true],
      [12, false],
      [11, false],
    ]);
  });

  it('(1.0.7 AT4) can undo a merge once the later change was undone', async () => {
    tables.person_identity_log = logTable([
      entry(13, 'assign_reports', { undone_at: '2026-11-05T00:00:00Z', moved: { report_ids: [1] } }),
      HISTORY[2],
    ]);

    const { history } = (await getPerson(1))!;

    expect(history.find((h) => h.id === 12)!.canUndo).toBe(true);
    expect(history.find((h) => h.id === 13)!.canUndo).toBe(false);
  });

  it('describes a merge that moved nothing', async () => {
    tables.person_identity_log = logTable([entry(12, 'merge', { other_person_id: 3, moved: { logins: [], site_ids: [] } })]);
    expect((await getPerson(1))!.history[0].summary).toBe('Nothing moved');
  });
});

describe('mergePeople', () => {
  it('(1.0.7 AT2) merges through the database with the admin as the actor', async () => {
    rpc.mockResolvedValue({ data: 12, error: null });

    expect(await mergePeople(1, 2, 'Same volunteer')).toEqual({ success: true, data: { logId: 12 } });
    expect(rpc).toHaveBeenCalledWith('merge_people', {
      p_survivor: 1,
      p_loser: 2,
      p_reason: 'Same volunteer',
      p_actor: ADMIN_ID,
      p_choices: {},
    });
  });

  it('(1.0.7 AT7) refuses a steward and an unapproved admin and calls nothing', async () => {
    signIn('steward');
    expect(await mergePeople(1, 2, 'x')).toEqual({ success: false, error: NOT_ADMIN });
    signIn('admin', false);
    expect(await mergePeople(1, 2, 'x')).toEqual({ success: false, error: NOT_ADMIN });
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    [1, 1, 'r', 'Choose two different people.'],
    [0, 2, 'r', 'Choose two different people.'],
    [1, 2.5, 'r', 'Choose two different people.'],
    [1, 2, '   ', REASON_ERROR],
    [1, 2, 'x'.repeat(501), REASON_ERROR],
  ])('(1.0.7 AT2) refuses merge(%p, %p) with a bad input before the database', async (survivor, loser, reason, message) => {
    expect(await mergePeople(survivor, loser, reason)).toEqual({ success: false, error: message });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('(1.0.7 AT2) passes on the database refusal for a person who was already merged', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '22023', message: 'A person who was already merged cannot be merged again.' } });
    expect(await mergePeople(1, 3, 'again')).toEqual({
      success: false,
      error: 'A person who was already merged cannot be merged again.',
    });
  });

  it('hides any other database error behind a generic message and logs it', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const error = { code: '23503', message: 'violates foreign key constraint "people_merged_into_fkey"' };
    rpc.mockResolvedValue({ data: null, error });

    expect(await mergePeople(1, 2, 'r')).toEqual({ success: false, error: SAVE_FAILED });
    expect(consoleSpy).toHaveBeenCalledWith('mergePeople failed', error);
    consoleSpy.mockRestore();
  });
});

describe('detachLogin', () => {
  it('(1.0.7 AT5) moves the login to a new person and returns the new person', async () => {
    rpc.mockResolvedValue({ data: 15, error: null });
    tables.person_identity_log = [{ other_person_id: 9, moved: { logins: [LOGIN] } }];

    expect(await detachLogin(LOGIN, '  Ann Work ', 'Two people')).toEqual({
      success: true,
      data: { logId: 15, newPersonId: 9 },
    });
    expect(rpc).toHaveBeenCalledWith('detach_login', {
      p_auth_user_id: LOGIN,
      p_display_name: 'Ann Work',
      p_reason: 'Two people',
      p_actor: ADMIN_ID,
    });
    expect(calls.person_identity_log[0]).toContainEqual(['eq', ['id', 15]]);
  });

  it.each([
    [LOGIN, '', 'r', 'Give the new person a name of 1 to 29 characters.'],
    [LOGIN, 'x'.repeat(30), 'r', 'Give the new person a name of 1 to 29 characters.'],
    [LOGIN, 'Ann', '', REASON_ERROR],
    ['not-a-uuid', 'Ann', 'r', 'Login not found.'],
  ])('(1.0.7 AT5) refuses detach(%p, %p) with a bad input before the database', async (login, name, reason, message) => {
    expect(await detachLogin(login, name, reason)).toEqual({ success: false, error: message });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('(1.0.7 AT5) passes on the refusal for a person with one login', async () => {
    const message = 'This person has only one login. There is nothing to detach.';
    rpc.mockResolvedValue({ data: null, error: { code: '22023', message } });
    expect(await detachLogin(LOGIN, 'Ann', 'r')).toEqual({ success: false, error: message });
  });

  it('(1.0.7 AT7) refuses a steward', async () => {
    signIn('steward');
    expect(await detachLogin(LOGIN, 'Ann', 'r')).toEqual({ success: false, error: NOT_ADMIN });
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe('countReportsByEmail and assignReportsByEmail', () => {
  it('(1.0.7 AT6) counts the reports a typed email would move', async () => {
    rpc.mockResolvedValue({ data: 3, error: null });
    expect(await countReportsByEmail('Ann@Old.test')).toEqual({ success: true, data: { count: 3 } });
    expect(rpc).toHaveBeenCalledWith('count_reports_by_email', { p_email: 'Ann@Old.test' });
  });

  it('(1.0.7 AT6) refuses an email with no @ and a steward', async () => {
    expect(await countReportsByEmail('ann')).toEqual({ success: false, error: 'Give the email address typed on the reports.' });
    signIn('steward');
    expect(await countReportsByEmail('a@b.test')).toEqual({ success: false, error: NOT_ADMIN });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('(1.0.7 AT6) assigns the reports, logs it and returns how many moved', async () => {
    rpc.mockResolvedValue({ data: 16, error: null });
    tables.person_identity_log = [{ other_person_id: null, moved: { report_ids: [4, 5, 6], email: 'ann@old.test' } }];

    expect(await assignReportsByEmail(1, 'ann@old.test', 'Old reports')).toEqual({
      success: true,
      data: { logId: 16, count: 3 },
    });
    expect(rpc).toHaveBeenCalledWith('assign_reports_by_email', {
      p_person: 1,
      p_email: 'ann@old.test',
      p_reason: 'Old reports',
      p_actor: ADMIN_ID,
    });
  });

  it.each([
    [0, 'a@b.test', 'r', 'Person not found.'],
    [1, 'nope', 'r', 'Give the email address typed on the reports.'],
    [1, 'a@b.test', ' ', REASON_ERROR],
  ])('(1.0.7 AT6) refuses assign(%p, %p) with a bad input before the database', async (id, email, reason, message) => {
    expect(await assignReportsByEmail(id, email, reason)).toEqual({ success: false, error: message });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('(1.0.7 AT6) passes on the refusal when no report has that email', async () => {
    const message = 'No report without an account has that email.';
    rpc.mockResolvedValue({ data: null, error: { code: '22023', message } });
    expect(await assignReportsByEmail(1, 'none@x.test', 'r')).toEqual({ success: false, error: message });
  });
});

describe('undoIdentityAction', () => {
  it('(1.0.7 AT4) undoes through the database with the admin and the reason', async () => {
    rpc.mockResolvedValue({ data: 17, error: null });

    expect(await undoIdentityAction(12, 'Wrong merge')).toEqual({ success: true, data: { logId: 17 } });
    expect(rpc).toHaveBeenCalledWith('undo_identity_action', { p_log_id: 12, p_reason: 'Wrong merge', p_actor: ADMIN_ID });
  });

  it('(1.0.7 AT4) passes on the refusal when a later change is in the way', async () => {
    const message = 'A later change to these people must be undone first.';
    rpc.mockResolvedValue({ data: null, error: { code: '22023', message } });
    expect(await undoIdentityAction(12, 'Wrong merge')).toEqual({ success: false, error: message });
  });

  it('(1.0.7 AT4) refuses a bad id, a missing reason and a steward before the database', async () => {
    expect(await undoIdentityAction(-1, 'r')).toEqual({ success: false, error: 'Nothing to undo.' });
    expect(await undoIdentityAction(12, '')).toEqual({ success: false, error: REASON_ERROR });
    signIn('steward');
    expect(await undoIdentityAction(12, 'r')).toEqual({ success: false, error: NOT_ADMIN });
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe('(1.0.7 R-F6) activity points are the live US 1.0.5 total over all logins', () => {
  const site = (id: number, points: number) => ({ id, namesite: `Site ${id}`, sir_points: points, is_active: true, archived_at: null });
  // Ann (logins u1, u3): a 4-point report and a 2-point photo. Person 2 (login u2): a 3-point report and a credited 5-point report.
  const POINT_REPORTS = [
    { id: 1, user_id: 'u1', inspection_date: '2026-05-01', created_at: '2026-05-01T00:00:00Z', inspection_no: 'A', sites_pa: site(10, 4) },
    { id: 2, user_id: 'u2', inspection_date: '2026-05-02', created_at: '2026-05-02T00:00:00Z', inspection_no: 'B', sites_pa: site(11, 3) },
    { id: 9, user_id: null, inspection_date: '2020-05-02', created_at: '2020-05-02T00:00:00Z', inspection_no: 'C', sites_pa: site(11, 5) },
  ];
  const points = async (id: number) => (await getPerson(id))?.activityPoints;
  const listed = async () => Object.fromEntries((await listPeople('', true)).filter((p) => p.id <= 2).map((p) => [p.id, p.activityPoints]));
  const setUp = (merged: boolean) => {
    const ann = PEOPLE[0] as ReturnType<typeof person>;
    tables.people = [
      { ...ann, person_logins: merged ? [...ann.person_logins, { auth_user_id: 'u2' }] : ann.person_logins },
      { ...PEOPLE[1], merged_into: merged ? 1 : null, person_logins: merged ? [] : [{ auth_user_id: 'u2' }] },
      ...PEOPLE.slice(2),
    ];
    tables.person_report_credits = [{ person_id: merged ? 1 : 2, response_id: 9 }];
  };

  beforeEach(() => {
    tables.form_responses = (log) => (log.some(([m, a]) => m === 'select' && String(a[0]).includes('sites_pa')) ? POINT_REPORTS : REPORTS);
    tables.homepage_image_uploads = [{ id: 7, user_id: 'u1', created_at: '2026-06-01T00:00:00Z', date: null, sites_pa: site(10, 0) }];
  });

  it('before a merge, after it and after the undo', async () => {
    setUp(false);
    expect([await points(1), await points(2)]).toEqual([6, 8]);
    expect(await listed()).toEqual({ 1: 6, 2: 8 });
    setUp(true); // person 2 merged into Ann: the login and the credit moved
    expect([await points(1), await points(2)]).toEqual([14, 0]);
    expect(await listed()).toEqual({ 1: 14, 2: 0 });
    setUp(false); // undone
    expect([await points(1), await points(2)]).toEqual([6, 8]);
  });

  it('reads only active, unarchived reports with a site, and photos with a site', async () => {
    setUp(false);
    tables.person_report_credits = [];
    await getPerson(1);
    const pointsQuery = calls.form_responses.find((log) => log.some(([m, a]) => m === 'select' && String(a[0]).includes('sir_points')))!;
    expect(pointsQuery).toEqual(expect.arrayContaining([
      ['eq', ['is_active', true]], ['not', ['site_id', 'is', null]], ['is', ['archived_at', null]], ['or', ['user_id.in.(u3,u1)']],
    ]));
    expect(calls.homepage_image_uploads[0]).toEqual(expect.arrayContaining([['in', ['user_id', ['u3', 'u1']]], ['not', ['site_id', 'is', null]]]));
  });
});
