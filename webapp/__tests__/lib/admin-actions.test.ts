const mockListUsers = jest.fn();
const mockCreateUser = jest.fn();
const mockUpdateUserById = jest.fn();
const mockDeleteUser = jest.fn();
const mockGetUserById = jest.fn();
const mockCreateClient = jest.fn();
const mockCreateServerSupabase = jest.fn();
const mockRequestsRange = jest.fn();
const mockRpc = jest.fn();
const mockPersonLogins = jest.fn();
const mockResend = jest.fn();

jest.mock("../../utils/supabase/admin", () => ({
  supabaseAdmin: {
    auth: {
      resend: (...args: unknown[]) => mockResend(...args),
      admin: {
        listUsers: (...args: unknown[]) => mockListUsers(...args),
        createUser: (...args: unknown[]) => mockCreateUser(...args),
        updateUserById: (...args: unknown[]) => mockUpdateUserById(...args),
        deleteUser: (...args: unknown[]) => mockDeleteUser(...args),
        getUserById: (...args: unknown[]) => mockGetUserById(...args),
      },
    },
    from: (table: string) =>
      table === "access_requests"
        ? { select: () => ({ order: () => ({ range: (...args: unknown[]) => mockRequestsRange(...args) }) }) }
        : mockPersonLogins(table),
    rpc: (...args: unknown[]) => mockRpc(...args),
  },
}));

jest.mock("../../utils/supabase/server", () => ({
  createClient: (...args: unknown[]) => mockCreateClient(...args),
  createServerSupabase: (...args: unknown[]) => mockCreateServerSupabase(...args),
}));

import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";
import {
  getAllUsers,
  reassignReportOwner,
  addUser,
  updateUser,
  deleteUser,
  decideAccessRequest,
} from "../../utils/admin-actions";

const mockSelectPersonLinks = jest.fn();

// The real repository reads person_logins in pages of 1000 rows.
const PERSON_LINK_PAGE = 1000;

function personLinks(data: {
  auth_user_id: string;
  person_id: number;
  people?: { display_name?: string | null; member_no: string | null } | null;
}[], nextPageError: unknown = null) {
  mockSelectPersonLinks.mockReturnValue({
    order: jest.fn(() => ({
      range: jest.fn(async (from: number, to: number) => ({
        data: data.slice(from, to + 1),
        error: from >= data.length ? nextPageError : null,
      })),
    })),
  });
  mockPersonLogins.mockReturnValue({ select: mockSelectPersonLinks });
}

function mockCaller(role: string | null, authenticated = true, userId = "caller-id") {
  const user =
    role === null
      ? null
      : { id: userId, app_metadata: { role, authenticated } };
  mockCreateClient.mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }),
    },
  });
}

describe("admin-actions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRequestsRange.mockResolvedValue({ data: [], error: null });
    mockRpc.mockResolvedValue({
      data: [{ request_status: "approved", decided_at: null, already_decided: false, has_request: false }],
      error: null,
    });
    personLinks([]);
  });

  describe('report ownership (GL-11 AT1)', () => {
    const targetId = '11111111-1111-4111-8111-111111111111';
    function database(error: unknown = null) {
      const query = {
        update: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(), select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ error }),
      };
      mockCreateServerSupabase.mockReturnValue({ from: jest.fn(() => query) });
      return query;
    }
    it('changes only the owner of an unarchived report for an approved admin', async () => {
      mockCaller('admin');
      mockGetUserById.mockResolvedValue({ data: { user: { app_metadata: { role: 'steward', authenticated: true } } }, error: null });
      const query = database();
      await reassignReportOwner(42, targetId);
      expect(query.update).toHaveBeenCalledWith({ user_id: targetId });
      expect(query.eq).toHaveBeenCalledWith('id', 42);
      expect(query.is).toHaveBeenCalledWith('archived_at', null);
    });
    it.each([['steward', true], ['admin', false], [null, true]])('rejects caller %s with approval %s before reading data', async (role, approved) => {
      mockCaller(role, approved);
      await expect(reassignReportOwner(42, targetId)).rejects.toThrow('Only admins');
      expect(mockGetUserById).not.toHaveBeenCalled();
      expect(mockCreateServerSupabase).not.toHaveBeenCalled();
    });
    it.each([null, { app_metadata: { role: 'steward', authenticated: false } }, { app_metadata: { role: 'unknown', authenticated: true } }])('rejects an unavailable or unapproved target', async (user) => {
      mockCaller('admin');
      mockGetUserById.mockResolvedValue({ data: { user }, error: null });
      await expect(reassignReportOwner(42, targetId)).rejects.toThrow('Select an approved account');
      expect(mockCreateServerSupabase).not.toHaveBeenCalled();
    });
    it('rejects invalid identifiers before reading the target', async () => {
      mockCaller('admin');
      await expect(reassignReportOwner(-1, targetId)).rejects.toThrow('Invalid report');
      await expect(reassignReportOwner(42, 'bad')).rejects.toThrow('Select an approved account');
      expect(mockGetUserById).not.toHaveBeenCalled();
    });
    it('reports account lookup and report update errors', async () => {
      mockCaller('admin');
      mockGetUserById.mockResolvedValueOnce({ data: {}, error: { message: 'failed' } });
      await expect(reassignReportOwner(42, targetId)).rejects.toThrow('could not be checked');
      expect(mockCreateServerSupabase).not.toHaveBeenCalled();
      mockGetUserById.mockResolvedValueOnce({ data: { user: { app_metadata: { role: 'admin', authenticated: true } } }, error: null });
      database({ message: 'not found or archived' });
      await expect(reassignReportOwner(42, targetId)).rejects.toThrow('was not changed');
    });
  });

  describe("getAllUsers", () => {
    it.each([
      ["steward", true],
      ["admin", false],
      [null, false],
      [null, true],
    ] as const)(
      "(F010h AT1, S5-OWN-15) reads no account data for role %s with approval %s",
      async (role, authenticated) => {
        mockCaller(role, authenticated);

        expect(await getAllUsers()).toEqual([]);
        expect(mockListUsers).not.toHaveBeenCalled();
        expect(mockRequestsRange).not.toHaveBeenCalled();
        expect(mockPersonLogins).not.toHaveBeenCalled();
        expect(mockCreateServerSupabase).not.toHaveBeenCalled();
      },
    );

    it("lists users for an approved admin", async () => {
      mockCaller("admin");
      mockListUsers.mockResolvedValue({
        data: {
          users: [
            {
              id: "u1",
              email: "a@b.com",
              app_metadata: { role: "admin", authenticated: true },
            },
          ],
        },
        error: null,
      });

      expect(await getAllUsers()).toEqual([
        { id: "u1", email: "a@b.com", role: "admin", authenticated: true },
      ]);
    });

    it('(F010h AT1) gives each login its saved member number, including shared person links', async () => {
      mockCaller('admin');
      mockListUsers.mockResolvedValue({
        data: {
          users: [
            { id: 'u1', email: 'one@b.com', app_metadata: { role: 'steward', authenticated: true } },
            { id: 'u2', email: 'two@b.com', app_metadata: { role: 'steward', authenticated: true } },
            { id: 'u3', email: 'three@b.com', app_metadata: { role: 'steward', authenticated: true } },
          ],
        },
        error: null,
      });
      personLinks([
        { auth_user_id: 'u1', person_id: 11, people: { member_no: 'SAPAA-000011' } },
        { auth_user_id: 'u2', person_id: 22, people: { member_no: 'SAPAA-000022' } },
        { auth_user_id: 'u3', person_id: 11, people: { member_no: 'SAPAA-000011' } },
      ]);

      expect(await getAllUsers()).toEqual([
        { id: 'u1', email: 'one@b.com', role: 'steward', authenticated: true, personId: 11, memberNo: 'SAPAA-000011' },
        { id: 'u2', email: 'two@b.com', role: 'steward', authenticated: true, personId: 22, memberNo: 'SAPAA-000022' },
        { id: 'u3', email: 'three@b.com', role: 'steward', authenticated: true, personId: 11, memberNo: 'SAPAA-000011' },
      ]);
      expect(mockSelectPersonLinks).toHaveBeenCalledWith(expect.stringContaining('member_no'));
    });

    it('(F010h AT1) finds a member number on a later page of logins', async () => {
      mockCaller('admin');
      mockListUsers.mockResolvedValue({
        data: {
          users: [
            { id: 'u1', email: 'one@b.com', app_metadata: { role: 'steward', authenticated: true } },
            { id: 'u2', email: 'two@b.com', app_metadata: { role: 'steward', authenticated: true } },
          ],
        },
        error: null,
      });
      const pageOne = Array.from({ length: PERSON_LINK_PAGE }, (_, index) => ({
        auth_user_id: `filler-${index}`,
        person_id: index + 1,
      }));
      personLinks([...pageOne, {
        auth_user_id: 'u2',
        person_id: 1001,
        people: { member_no: 'SAPAA-001001' },
      }]);

      const users = await getAllUsers();
      expect(users[0].personId).toBeUndefined();
      expect(users[1]).toMatchObject({ personId: 1001, memberNo: 'SAPAA-001001' });
    });

    it('(F010h AT2) leaves the member number empty for a missing number or login link', async () => {
      mockCaller('admin');
      mockListUsers.mockResolvedValue({
        data: {
          users: [
            { id: 'u1', email: 'one@b.com', app_metadata: { role: 'steward', authenticated: true } },
            { id: 'u2', email: 'two@b.com', app_metadata: { role: 'steward', authenticated: true } },
          ],
        },
        error: null,
      });
      personLinks([{ auth_user_id: 'u1', person_id: 11, people: { member_no: null } }]);

      const users = await getAllUsers();
      expect(users[0].personId).toBe(11);
      expect(users[1].personId).toBeUndefined();
      for (const user of users) {
        expect(user.memberNo).toBeUndefined();
        expect(user.personLinkUnavailable).toBeUndefined();
      }
    });

    it.each([
      ['first', 0],
      ['second', PERSON_LINK_PAGE],
    ] as const)('(F010h AT1, AT2) lists accounts without member numbers when the %s page fails', async (failedPage, linkCount) => {
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      mockCaller('admin');
      mockListUsers.mockResolvedValue({
        data: {
          users: [{ id: 'u1', email: 'one@b.com', app_metadata: { role: 'admin', authenticated: true } }],
        },
        error: null,
      });
      const links = Array.from({ length: linkCount }, (_, index) => ({
        auth_user_id: index === 0 ? 'u1' : `filler-${index}`,
        person_id: index + 1,
        people: { member_no: `SAPAA-${String(index + 1).padStart(6, '0')}` },
      }));
      personLinks(links, { message: `Could not load the ${failedPage} page of person links` });

      const users = await getAllUsers();
      expect(users).toEqual([
        { id: 'u1', email: 'one@b.com', role: 'admin', authenticated: true, personLinkUnavailable: true },
      ]);
      expect(users[0]).not.toHaveProperty('memberNo');
      expect(mockSelectPersonLinks).toHaveBeenCalledTimes(1 + linkCount / PERSON_LINK_PAGE);
      errorSpy.mockRestore();
    });

    it('(F014a AT1) gives each account the display name and member number of its person', async () => {
      mockCaller('admin');
      mockListUsers.mockResolvedValue({
        data: {
          users: [{ id: 'u1', email: 'amy@b.com', app_metadata: { role: 'steward', authenticated: true } }],
        },
        error: null,
      });
      personLinks([
        { auth_user_id: 'u1', person_id: 11, people: { display_name: 'Amy Bell', member_no: 'SAPAA-000011' } },
      ]);

      expect(await getAllUsers()).toEqual([
        {
          id: 'u1',
          email: 'amy@b.com',
          role: 'steward',
          authenticated: true,
          personId: 11,
          displayName: 'Amy Bell',
          memberNo: 'SAPAA-000011',
        },
      ]);
      const select = mockPersonLogins.mock.results[0].value.select;
      expect(select).toHaveBeenCalledWith('auth_user_id, person_id, people(display_name, member_no)');
    });

    it('(F014a AT1 failure) gives no display name or member number when the login has no person link', async () => {
      mockCaller('admin');
      mockListUsers.mockResolvedValue({
        data: {
          users: [{ id: 'u1', email: 'amy@b.com', app_metadata: { role: 'steward', authenticated: true } }],
        },
        error: null,
      });
      personLinks([]);

      const users = await getAllUsers();

      expect(users).toEqual([
        { id: 'u1', email: 'amy@b.com', role: 'steward', authenticated: true },
      ]);
      expect(users[0]).not.toHaveProperty('personId');
      expect(users[0]).not.toHaveProperty('displayName');
      expect(users[0]).not.toHaveProperty('memberNo');
    });

    // Admin route auth checks (Sprint 2 dev task): the accounts page must list every user.
    it("reads every page of users, not only the first", async () => {
      mockCaller("admin");
      const page = (count: number, offset: number) =>
        Array.from({ length: count }, (_, index) => ({
          id: `u${offset + index}`,
          email: `u${offset + index}@b.com`,
          app_metadata: { role: "steward", authenticated: true },
        }));
      mockListUsers
        .mockResolvedValueOnce({ data: { users: page(1000, 0) }, error: null })
        .mockResolvedValueOnce({ data: { users: page(2, 1000) }, error: null });

      const users = await getAllUsers();

      expect(users).toHaveLength(1002);
      expect(users[1001].id).toBe("u1001");
      expect(mockListUsers).toHaveBeenNthCalledWith(1, { page: 1, perPage: 1000 });
      expect(mockListUsers).toHaveBeenNthCalledWith(2, { page: 2, perPage: 1000 });
    });

    it("(#605 F50) fails when a later page fails, so no partial or empty list shows", async () => {
      mockCaller("admin");
      const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
      mockListUsers
        .mockResolvedValueOnce({
          data: { users: Array.from({ length: 1000 }, (_, index) => ({ id: `u${index}`, app_metadata: {} })) },
          error: null,
        })
        .mockResolvedValueOnce({ data: { users: [] }, error: { message: "boom" } });

      await expect(getAllUsers()).rejects.toThrow('The accounts could not be loaded. Try again.');
      errorSpy.mockRestore();
    });
  });

  describe("addUser", () => {
    it.each([undefined, "", "x".repeat(5)])("(#688) refuses a missing or short new password before creating an account", async (password) => {
      mockCaller("admin");

      const user = { email: "new@example.test", password } as Parameters<typeof addUser>[0];
      await expect(addUser(user)).resolves.toEqual({
        success: false,
        error: "Password must be at least 6 characters.",
      });
      expect(mockCreateUser).not.toHaveBeenCalled();
      expect(mockResend).not.toHaveBeenCalled();
    });

    it.each([" ".repeat(6), " \t".repeat(3)])("(#688) refuses a whitespace-only initial password before creating an account", async (password) => {
      mockCaller("admin");
      mockCreateUser.mockResolvedValue({ data: {}, error: null });
      mockResend.mockResolvedValue({ data: {}, error: null });

      await expect(addUser({ email: "new@example.test", password })).resolves.toEqual({
        success: false,
        error: "Password must include a non-whitespace character.",
      });
      expect(mockCreateUser).not.toHaveBeenCalled();
      expect(mockResend).not.toHaveBeenCalled();
    });

    it("refuses a steward and creates nothing", async () => {
      mockCaller("steward");

      const result = await addUser({ email: "x@y.com", password: "pass123" });

      expect(result.success).toBe(false);
      expect(mockCreateUser).not.toHaveBeenCalled();
    });

    it.each(["pass123", "  x   "])("writes role, approval and the original password for an approved admin", async (password) => {
      mockCaller("admin");
      mockCreateUser.mockResolvedValue({ data: {}, error: null });
      mockResend.mockResolvedValue({ data: {}, error: null });

      const result = await addUser({ email: "x@y.com", password });

      expect(result).toEqual({ success: true });
      expect(mockCreateUser).toHaveBeenCalledWith({
        email: "x@y.com",
        password,
        app_metadata: { role: "steward", authenticated: false },
      });
    });

    it("(F010c #502) requests the verification email after the account is created", async () => {
      mockCaller("admin");
      mockCreateUser.mockResolvedValue({ data: {}, error: null });
      mockResend.mockResolvedValue({ data: {}, error: null });

      expect(await addUser({ email: "x@y.com", password: "pass123" })).toEqual({ success: true });
      expect(mockResend).toHaveBeenCalledWith({ type: "signup", email: "x@y.com" });
    });

    it.each(["superuser", "", null, "Admin"])("(#671) refuses to create an account with unsupported role %j", async (role) => {
      mockCaller("admin");

      const result = await addUser({ email: "new@example.test", password: "x".repeat(6), role: role as string });

      expect(result).toEqual({ success: false, error: "Choose Admin or Steward." });
      expect(mockCreateUser).not.toHaveBeenCalled();
      expect(mockResend).not.toHaveBeenCalled();
    });

    it.each([null, "false"])("(#671) refuses a supplied non-boolean approval value", async (approval) => {
      mockCaller("admin");

      const result = await addUser({
        email: "new@example.test", password: "x".repeat(6), authenticated: approval as unknown as boolean,
      });

      expect(result).toEqual({ success: false, error: "Invalid account approval value." });
      expect(mockCreateUser).not.toHaveBeenCalled();
      expect(mockResend).not.toHaveBeenCalled();
    });

    it("(F010c #502 failure) reports a refused dispatch apart from the created account", async () => {
      mockCaller("admin");
      mockCreateUser.mockResolvedValue({ data: {}, error: null });
      mockResend.mockResolvedValue({
        data: {},
        error: new AuthApiError("Email rate limit exceeded", 429, "over_email_send_rate_limit"),
      });

      expect(await addUser({ email: "x@y.com", password: "pass123" })).toEqual({
        success: true,
        emailError: "Email rate limit exceeded",
      });
    });

    it.each([
      new AuthRetryableFetchError("{}", 504),
      new AuthApiError(" {}", 400, undefined),
    ])("(F010c #502 failure) keeps the account when dispatch is unconfirmed (%s)", async (error) => {
      mockCaller("admin");
      mockCreateUser.mockResolvedValue({ data: {}, error: null });
      mockResend.mockResolvedValue({ data: {}, error });

      expect(await addUser({ email: "x@y.com", password: "pass123" })).toEqual({
        success: true,
        emailDispatchWarning: "SAPAA could not confirm whether the verification email was sent. Ask the recipient to check their inbox and spam folder.",
      });
      expect(mockCreateUser).toHaveBeenCalledTimes(1);
      expect(mockResend).toHaveBeenCalledTimes(1);
    });

    it("(F010c #502 failure) keeps the account when the dispatch request throws", async () => {
      mockCaller("admin");
      mockCreateUser.mockResolvedValue({ data: {}, error: null });
      mockResend.mockRejectedValueOnce(new Error("Connection lost"));

      expect(await addUser({ email: "x@y.com", password: "pass123" })).toEqual({
        success: true,
        emailDispatchWarning: "SAPAA could not confirm whether the verification email was sent. Ask the recipient to check their inbox and spam folder.",
      });
      expect(mockCreateUser).toHaveBeenCalledTimes(1);
      expect(mockResend).toHaveBeenCalledTimes(1);
    });

    it("(F010c #502 failure) sends no email when the account was not created", async () => {
      mockCaller("admin");
      mockCreateUser.mockResolvedValue({ data: {}, error: { message: "User already registered" } });

      expect(await addUser({ email: "x@y.com", password: "pass123" })).toEqual({
        success: false,
        error: "User already registered",
      });
      expect(mockResend).not.toHaveBeenCalled();
    });
  });

  describe("deleteUser", () => {
    const ownId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const otherId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

    it("refuses a steward and deletes nothing", async () => {
      mockCaller("steward");

      const result = await deleteUser(otherId);

      expect(result.success).toBe(false);
      expect(mockDeleteUser).not.toHaveBeenCalled();
    });

    it("(S5-PM-27) refuses an approved admin who deletes their own account", async () => {
      mockCaller("admin", true, ownId);

      expect(await deleteUser(ownId.toUpperCase())).toEqual({
        success: false,
        error: "You cannot delete your own account.",
      });
      expect(mockDeleteUser).not.toHaveBeenCalled();
    });

    it.each([null, 42, {}, "invalid-account-id", `${otherId}\n`])("(S5-PM-27) refuses invalid account ID %j before calling Auth", async (value) => {
      mockCaller("admin", true, ownId);

      expect(await deleteUser(value as unknown as string)).toEqual({
        success: false,
        error: "Invalid account ID.",
      });
      expect(mockDeleteUser).not.toHaveBeenCalled();
    });

    it("(S5-PM-27) deletes another account for an approved admin", async () => {
      mockCaller("admin", true, ownId);
      mockDeleteUser.mockResolvedValue({ error: null });

      expect(await deleteUser(otherId)).toEqual({ success: true });
      expect(mockDeleteUser).toHaveBeenCalledWith(otherId);
    });

    it.each([
      [404, "user_not_found", "This account no longer exists. Reload Accounts to update the list."],
      [401, "bad_jwt", "The server could not delete the account. Reload Accounts before trying again."],
      [500, "unexpected_failure", "The server could not delete the account. Reload Accounts before trying again."],
      [400, "validation_failed", "This account could not be deleted. Reload Accounts before trying again."],
      [404, undefined, "This account could not be deleted. Reload Accounts before trying again."],
    ] as const)("(#670) explains Auth status %i and code %s without internal details", async (status, code, message) => {
      mockCaller("admin", true, ownId);
      mockDeleteUser.mockResolvedValue({ error: new AuthApiError("Synthetic gateway details", status, code) });
      const log = jest.spyOn(console, "error").mockImplementation(() => {});

      try {
        await expect(deleteUser(otherId)).resolves.toEqual({ success: false, error: message });
        expect(log.mock.calls).toEqual([
          ["Account deletion failed", { type: "AuthApiError", status, ...(code && { code }) }],
        ]);
      } finally {
        log.mockRestore();
      }
    });

    it("(#670) omits unrecognized SDK codes from deletion diagnostics", async () => {
      mockCaller("admin", true, ownId);
      const error = new AuthApiError("Synthetic gateway details", 500, undefined);
      Object.assign(error, { code: "unrecognized_gateway_code" });
      mockDeleteUser.mockResolvedValue({ error });
      const log = jest.spyOn(console, "error").mockImplementation(() => {});

      try {
        await expect(deleteUser(otherId)).resolves.toEqual({
          success: false,
          error: "The server could not delete the account. Reload Accounts before trying again.",
        });
        expect(log.mock.calls).toEqual([["Account deletion failed", { type: "AuthApiError", status: 500 }]]);
      } finally {
        log.mockRestore();
      }
    });

    it("(#670) asks the admin to check Accounts after an unconfirmed deletion", async () => {
      mockCaller("admin", true, ownId);
      mockDeleteUser
        .mockResolvedValueOnce({ error: new AuthRetryableFetchError("Gateway response missing", 504) })
        .mockRejectedValueOnce(new Error("The connection ended before the response"));
      const log = jest.spyOn(console, "error").mockImplementation(() => {});
      try {
        const result = {
          success: false,
          error: "The account deletion could not be confirmed. Reload Accounts to check before you try again.",
        };
        await expect(deleteUser(otherId)).resolves.toEqual(result);
        await expect(deleteUser(otherId)).resolves.toEqual(result);
        expect(log.mock.calls).toEqual([
          ["Account deletion failed", { type: "AuthRetryableFetchError", status: 504 }],
          ["Account deletion failed", { type: "UnexpectedError" }],
        ]);
      } finally {
        log.mockRestore();
      }
    });
  });

  describe("updateUser", () => {
    it("refuses a steward and writes nothing", async () => {
      mockCaller("steward");

      const result = await updateUser({
        id: "u1",
        email: "x@y.com",
        role: "admin",
        authenticated: true,
      });

      expect(result.success).toBe(false);
      expect(mockGetUserById).not.toHaveBeenCalled();
      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it("(#671, 5.0.7 AT4) refuses to remove its caller's own approval before reading or writing", async () => {
      const userId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
      mockCaller("admin", true, userId);

      const result = await updateUser({
        id: userId.toUpperCase(), email: "admin@example.test", role: "admin", authenticated: false,
      });

      expect(result).toEqual({ success: false, error: "You cannot remove approval from your own account." });
      expect(mockGetUserById).not.toHaveBeenCalled();
      expect(mockRpc).not.toHaveBeenCalled();
      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it.each([
      { role: "superuser", authenticated: true, error: "Choose Admin or Steward." },
      { role: "", authenticated: true, error: "Choose Admin or Steward." },
      { role: null, authenticated: true, error: "Choose Admin or Steward." },
      { role: "Admin", authenticated: true, error: "Choose Admin or Steward." },
      { role: "admin", authenticated: "false", error: "Invalid account approval value." },
    ])("(#671) refuses an invalid account role or approval before writing", async ({ role, authenticated, error }) => {
      mockCaller("admin");

      const result = await updateUser({
        id: "u1", email: "other@example.test", role: role as string, authenticated: authenticated as boolean,
      });

      expect(result).toEqual({ success: false, error });
      expect(mockGetUserById).not.toHaveBeenCalled();
      expect(mockRpc).not.toHaveBeenCalled();
      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it("refuses a signed-out caller", async () => {
      mockCaller(null);

      const result = await updateUser({
        id: "u1",
        email: "x@y.com",
        role: "admin",
        authenticated: true,
      });

      expect(result.success).toBe(false);
      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it("refuses an unapproved admin", async () => {
      mockCaller("admin", false);

      const result = await updateUser({
        id: "u1",
        email: "x@y.com",
        role: "admin",
        authenticated: true,
      });

      expect(result.success).toBe(false);
      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it("fails without writing when the user lookup fails", async () => {
      mockCaller("admin");
      mockGetUserById.mockResolvedValue({
        data: { user: null },
        error: { message: "not found" },
      });

      const result = await updateUser({
        id: "u1",
        email: "x@y.com",
        role: "admin",
        authenticated: true,
      });

      expect(result).toEqual({ success: false, error: "not found" });
      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it("keeps existing app_metadata keys on success for an approved admin", async () => {
      mockCaller("admin");
      mockGetUserById.mockResolvedValue({
        data: {
          user: {
            id: "u1",
            app_metadata: {
              provider: "email",
              providers: ["email"],
              role: "steward",
            },
          },
        },
        error: null,
      });
      mockUpdateUserById.mockResolvedValue({ data: { id: "u1" }, error: null });

      const result = await updateUser({
        id: "u1",
        email: "x@y.com",
        role: "admin",
        authenticated: true,
      });

      expect(result.success).toBe(true);
      expect(mockUpdateUserById).toHaveBeenCalledWith("u1", {
        email: "x@y.com",
        app_metadata: {
          provider: "email",
          providers: ["email"],
          role: "admin",
          authenticated: true,
        },
      });
    });

    const applicantUpdate = { id: "u1", email: "x@y.com", role: "steward", authenticated: false };

    it("records a rejection without deleting the login (5.0.9 AT2)", async () => {
      mockCaller("admin");
      mockGetUserById.mockResolvedValue({
        data: { user: { id: "u1", app_metadata: { provider: "email", authenticated: false } } },
        error: null,
      });
      mockUpdateUserById.mockResolvedValue({ data: {}, error: null });

      expect((await updateUser({ ...applicantUpdate, accessRejected: true })).success).toBe(true);
      expect(mockUpdateUserById).toHaveBeenCalledWith("u1", {
        email: "x@y.com",
        app_metadata: { provider: "email", role: "steward", authenticated: false, access_rejected: true },
      });
      expect(mockDeleteUser).not.toHaveBeenCalled();
    });

    it("clears rejection when the account is approved (5.0.9 AT3)", async () => {
      mockCaller("admin");
      mockGetUserById.mockResolvedValue({
        data: { user: { id: "u1", app_metadata: { access_rejected: true } } },
        error: null,
      });
      mockUpdateUserById.mockResolvedValue({ data: {}, error: null });

      expect((await updateUser({ ...applicantUpdate, authenticated: true })).success).toBe(true);
      expect(mockUpdateUserById).toHaveBeenCalledWith("u1", {
        email: "x@y.com",
        app_metadata: { role: "steward", authenticated: true, access_rejected: false },
      });
    });

    it("refuses to set both approval and rejection (5.0.9 AT2, AT3 failure)", async () => {
      mockCaller("admin");
      const result = await updateUser({ ...applicantUpdate, authenticated: true, accessRejected: true });
      expect(result.success).toBe(false);
      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it("refuses self-rejection and rejection by a non-admin (5.0.9 AT2 failure)", async () => {
      mockCaller("admin");
      expect((await updateUser({ ...applicantUpdate, id: "caller-id", accessRejected: true })).success).toBe(false);
      mockCaller("steward");
      expect((await updateUser({ ...applicantUpdate, accessRejected: true })).success).toBe(false);
      expect(mockGetUserById).not.toHaveBeenCalled();
      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });
  });

  describe("access request decisions (5.0.7)", () => {
    const applicantId = "11111111-1111-4111-8111-111111111111";
    const applicant = { id: applicantId, email: "pat@example.com", app_metadata: { role: "steward", authenticated: false } };
    const admin = { id: "caller-id", email: "admin@example.com", app_metadata: { role: "admin", authenticated: true } };
    const requestRow = {
      user_id: applicantId,
      full_name: "Pat Steward",
      email: "pat@example.com",
      phone: "780-555-0100",
      reason: "Other",
      other_details: "Former board member",
      status: "pending",
      terms_version: 2,
      accepted_at: "2026-11-10T18:00:00.000Z",
      created_at: "2026-11-10T18:05:00.000Z",
      decided_by: null,
      decided_at: null,
      access_terms: { term_one: "Term one text", term_two: "Term two text" },
    };

    function listUsers(...users: object[]) {
      mockListUsers.mockResolvedValue({ data: { users }, error: null });
    }

    it("(5.0.7 AT2) lists each request with its details and both accepted terms", async () => {
      mockCaller("admin");
      listUsers(applicant, admin);
      mockRequestsRange.mockResolvedValue({ data: [requestRow], error: null });

      const [pat] = await getAllUsers();

      expect(pat.request).toEqual({
        fullName: "Pat Steward",
        email: "pat@example.com",
        phone: "780-555-0100",
        reason: "Other",
        otherDetails: "Former board member",
        status: "pending",
        termsVersion: 2,
        terms: ["Term one text", "Term two text"],
        acceptedAt: "2026-11-10T18:00:00.000Z",
        createdAt: "2026-11-10T18:05:00.000Z",
        decidedBy: null,
        decidedAt: null,
      });
    });

    it("(5.0.7 AT7) names the admin who decided", async () => {
      mockCaller("admin");
      listUsers(applicant, admin);
      mockRequestsRange.mockResolvedValue({
        data: [{ ...requestRow, status: "approved", decided_by: "caller-id", decided_at: "2026-11-11T16:00:00.000Z" }],
        error: null,
      });

      const [pat] = await getAllUsers();

      expect(pat.request).toMatchObject({ status: "approved", decidedBy: "admin@example.com", decidedAt: "2026-11-11T16:00:00.000Z" });
    });

    it("(5.0.7 AT11) keeps legacy accounts without a request in the list", async () => {
      mockCaller("admin");
      listUsers(applicant, admin);

      const users = await getAllUsers();

      expect(users).toHaveLength(2);
      expect(users[0]).not.toHaveProperty("request");
    });

    it("(5.0.7 AT10) reports an error instead of a partial list when the requests cannot load", async () => {
      mockCaller("admin");
      listUsers(applicant);
      mockRequestsRange.mockResolvedValue({ data: null, error: { message: "timeout" } });
      jest.spyOn(console, "error").mockImplementation(() => {});

      await expect(getAllUsers()).rejects.toThrow("Access requests could not load. Try again.");
    });

    it("(5.0.7 AT3, AT4, AT7, AT9) approves a request with the deciding admin in one database call", async () => {
      mockCaller("admin");

      await expect(decideAccessRequest(applicantId, "approved")).resolves.toEqual({ success: true, alreadyDecided: false });

      expect(mockRpc).toHaveBeenCalledWith("decide_access_request", {
        target_user_id: applicantId,
        decision: "approved",
        admin_user_id: "caller-id",
      });
      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it("(5.0.7 AT5, AT6) rejects a request", async () => {
      mockCaller("admin");

      await decideAccessRequest(applicantId, "rejected");

      expect(mockRpc).toHaveBeenCalledWith("decide_access_request", expect.objectContaining({ decision: "rejected" }));
    });

    it("(5.0.7 AT8) reports a repeated decision as already made", async () => {
      mockCaller("admin");
      mockRpc.mockResolvedValue({
        data: [{ request_status: "approved", decided_at: "2026-11-11T16:00:00.000Z", already_decided: true, has_request: true }],
        error: null,
      });

      await expect(decideAccessRequest(applicantId, "approved")).resolves.toEqual({ success: true, alreadyDecided: true });
    });

    it("(5.0.7 AT9) refuses a steward and does not decide", async () => {
      mockCaller("steward");

      await expect(decideAccessRequest(applicantId, "approved")).resolves.toEqual({
        success: false,
        error: "Only admins can manage user accounts.",
      });
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it("(5.0.7 AT9) gives a steward no request details", async () => {
      mockCaller("steward");

      expect(await getAllUsers()).toEqual([]);
      expect(mockRequestsRange).not.toHaveBeenCalled();
    });

    it("(5.0.7 AT3, AT10) reports a failed decision without claiming success", async () => {
      mockCaller("admin");
      mockRpc.mockResolvedValue({ data: null, error: { code: "57014", message: "timeout" } });
      jest.spyOn(console, "error").mockImplementation(() => {});

      await expect(decideAccessRequest(applicantId, "approved")).resolves.toEqual({
        success: false,
        error: "The decision was not saved. Reload and try again.",
      });
    });

    it("(5.0.7 AT5, #671) recognizes the same account in both supported UUID cases", async () => {
      const ownId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
      mockCaller("admin", true, ownId);

      await expect(decideAccessRequest(ownId, "rejected")).resolves.toEqual({
        success: false,
        error: "You cannot reject your own account.",
      });
      await expect(decideAccessRequest(ownId.toUpperCase(), "rejected")).resolves.toEqual({
        success: false,
        error: "You cannot reject your own account.",
      });
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it("(5.0.7 AT4) approves through the same database call when an account is saved as approved", async () => {
      mockCaller("admin");
      mockGetUserById.mockResolvedValue({ data: { user: applicant }, error: null });
      mockUpdateUserById.mockResolvedValue({ data: { user: applicant }, error: null });

      await updateUser({ id: applicantId, email: "pat@example.com", role: "steward", authenticated: true });

      expect(mockRpc).toHaveBeenCalledWith("decide_access_request", expect.objectContaining({ decision: "approved" }));
      expect(mockRpc.mock.invocationCallOrder[0]).toBeLessThan(mockUpdateUserById.mock.invocationCallOrder[0]);
    });

    it("(5.0.7 AT10) does not save the other account changes when the decision fails", async () => {
      mockCaller("admin");
      mockGetUserById.mockResolvedValue({ data: { user: applicant }, error: null });
      mockRpc.mockResolvedValue({ data: null, error: { code: "57014" } });
      jest.spyOn(console, "error").mockImplementation(() => {});

      const result = await updateUser({ id: applicantId, email: "pat@example.com", role: "steward", authenticated: true });

      expect(result).toEqual({ success: false, error: "The decision was not saved. Reload and try again." });
      expect(mockUpdateUserById).not.toHaveBeenCalled();
    });

    it("(5.0.7 AT4) moves the request back to pending when an account is saved as Pending", async () => {
      mockCaller("admin");
      mockGetUserById.mockResolvedValue({
        data: { user: { ...applicant, app_metadata: { role: "steward", authenticated: true, access_rejected: false } } },
        error: null,
      });
      mockUpdateUserById.mockResolvedValue({ data: { user: applicant }, error: null });

      const result = await updateUser({ id: applicantId, email: "pat@example.com", role: "steward", authenticated: false, accessRejected: false });

      expect(result.success).toBe(true);
      expect(mockRpc).toHaveBeenCalledWith("decide_access_request", expect.objectContaining({ decision: "pending" }));
      expect(mockUpdateUserById).toHaveBeenCalledWith(applicantId, {
        email: "pat@example.com",
        app_metadata: { role: "steward", authenticated: false, access_rejected: false },
      });
    });

    it("(5.0.7 AT10) says the decision was saved when only the other account changes fail", async () => {
      mockCaller("admin");
      mockGetUserById.mockResolvedValue({ data: { user: applicant }, error: null });
      mockUpdateUserById.mockResolvedValue({ data: null, error: { message: "Invalid email" } });

      const result = await updateUser({ id: applicantId, email: "bad", role: "steward", authenticated: true });

      expect(result).toEqual({
        success: false,
        error: "The access decision was saved, but the other changes were not: Invalid email",
      });
    });

    it("(5.0.7 AT10) reports only the account error when the decision was already saved", async () => {
      mockCaller("admin");
      mockGetUserById.mockResolvedValue({ data: { user: applicant }, error: null });
      mockRpc.mockResolvedValue({
        data: [{ request_status: "pending", decided_at: null, already_decided: true, has_request: true }],
        error: null,
      });
      mockUpdateUserById.mockResolvedValue({ data: null, error: { message: "Invalid email" } });

      const result = await updateUser({ id: applicantId, email: "bad", role: "steward", authenticated: false, accessRejected: false });

      expect(result).toEqual({ success: false, error: "Invalid email" });
    });

    it("(5.0.7 AT9) refuses an admin whose own account is not approved", async () => {
      mockCaller("admin", false);

      await expect(decideAccessRequest(applicantId, "approved")).resolves.toEqual({
        success: false,
        error: "Only admins can manage user accounts.",
      });
      expect(mockRpc).not.toHaveBeenCalled();
    });
  });
});
