// Create mock functions before the mock is defined
const mockSignInWithPassword = jest.fn();
const mockSignUp = jest.fn();
const mockSignInWithOAuth = jest.fn();
const mockSignOut = jest.fn();
const mockGetSession = jest.fn();
const mockOnAuthStateChange = jest.fn();

// Mock must be defined before importing the module that uses it
jest.mock("../../utils/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getSession: mockGetSession,
      onAuthStateChange: mockOnAuthStateChange,
      signInWithPassword: mockSignInWithPassword,
      signUp: mockSignUp,
      signInWithOAuth: mockSignInWithOAuth,
      signOut: mockSignOut,
    },
  }),
}));

// Import the module AFTER the mock is set up
import * as authModule from "../../services/auth";

describe("Supabase Auth Module", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("login", () => {
    it("logs in successfully", async () => {
      mockSignInWithPassword.mockResolvedValue({
        data: { user: { id: "1", email: "a@b.com" } },
        error: null,
      });

      const result = await authModule.login("a@b.com", "pass123");
      expect(result).toEqual({ success: true });
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: "a@b.com",
        password: "pass123",
      });
    });

    it("returns error if Supabase fails", async () => {
      mockSignInWithPassword.mockResolvedValue({
        data: null,
        error: { message: "Invalid" },
      });

      const result = await authModule.login("a@b.com", "pass123");
      expect(result).toEqual({ success: false, error: "Invalid" });
    });

    it("handles thrown errors", async () => {
      mockSignInWithPassword.mockRejectedValue(new Error("Fail"));

      const result = await authModule.login("a@b.com", "pass123");
      expect(result).toEqual({ success: false, error: "Fail" });
    });
  });

  describe("signup", () => {
    it("validates email and password", async () => {
      expect(await authModule.signup("invalid", "123456")).toEqual({
        success: false,
        error: "Please enter a valid email",
      });
      expect(await authModule.signup("a@b.com", "123")).toEqual({
        success: false,
        error: "Password must be at least 6 characters",
      });
    });

    it("signs up successfully with authenticated: false and needs confirmation", async () => {
      mockSignUp.mockResolvedValue({
        data: { user: { id: "1", email: "a@b.com", confirmed_at: null, app_metadata: { role: 'steward', authenticated: false } } },
        error: null,
      });

      const result = await authModule.signup("a@b.com", "123456");
      expect(result).toEqual({ success: true, needsConfirmation: true });
    });

    it("signs up successfully with authenticated: false and already confirmed", async () => {
      mockSignUp.mockResolvedValue({
        data: { user: { id: "1", email: "a@b.com", confirmed_at: "2025-11-30", app_metadata: { role: 'steward', authenticated: false } } },
        error: null,
      });

      const result = await authModule.signup("a@b.com", "123456");
      expect(result).toEqual({ success: true, needsConfirmation: false });
    });

    it("does not write the role or the approval flag at signup", async () => {
      mockSignUp.mockResolvedValue({
        data: { user: { id: "1", email: "a@b.com", confirmed_at: null } },
        error: null,
      });

      await authModule.signup("a@b.com", "123456");
      expect(mockSignUp).toHaveBeenCalledWith(
        expect.objectContaining({ options: expect.not.objectContaining({ data: expect.anything() }) })
      );
    });

    it("(5.0.5 AT5, AT6) sends registration answers and consent to the server", async () => {
      const previousFetch = global.fetch;
      const fetchMock = jest.fn().mockResolvedValue({
        ok: true, json: async () => ({ success: true, needsConfirmation: true }),
      });
      global.fetch = fetchMock;
      const accessRequest = {
        fullName: "Pat Steward",
        reason: "Current SAPAA Member",
        otherDetails: "",
        termsVersion: 3,
        acceptedTermOne: true,
        acceptedTermTwo: true,
      };

      try {
        expect(await authModule.signup("a@b.com", "123456", accessRequest))
          .toEqual({ success: true, needsConfirmation: true });
        expect(fetchMock).toHaveBeenCalledWith('/signup/request', expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ email: 'a@b.com', password: '123456', accessRequest }),
        }));
        expect(mockSignUp).not.toHaveBeenCalled();
      } finally {
        global.fetch = previousFetch;
      }
    });

    it("returns error if Supabase fails", async () => {
      mockSignUp.mockResolvedValue({ data: null, error: { message: "Fail" } });

      const result = await authModule.signup("a@b.com", "123456");
      expect(result).toEqual({ success: false, error: "Fail" });
    });
  });

  describe("OAuth login", () => {
    it("Google login success", async () => {
      mockSignInWithOAuth.mockResolvedValue({ data: {}, error: null });
      const result = await authModule.signInWithGoogle();
      expect(result).toEqual({ success: true });
      expect(mockSignInWithOAuth).toHaveBeenCalledWith({
        provider: "google",
        options: expect.any(Object),
      });
    });

    it("Google login failure", async () => {
      mockSignInWithOAuth.mockResolvedValue({ data: null, error: { message: "Fail" } });
      const result = await authModule.signInWithGoogle();
      expect(result).toEqual({ success: false, error: "Fail" });
    });

    it("Microsoft login success", async () => {
      mockSignInWithOAuth.mockResolvedValue({ data: {}, error: null });
      const result = await authModule.signInWithMicrosoft();
      expect(result).toEqual({ success: true });
      expect(mockSignInWithOAuth).toHaveBeenCalledWith({
        provider: "azure",
        options: expect.any(Object),
      });
    });

    it("Microsoft login failure", async () => {
      mockSignInWithOAuth.mockResolvedValue({ data: null, error: { message: "Fail" } });
      const result = await authModule.signInWithMicrosoft();
      expect(result).toEqual({ success: false, error: "Fail" });
    });
  });

  describe("logout", () => {
    it("logs out successfully (5.0.4 AT1)", async () => {
      mockSignOut.mockResolvedValue({ error: null });
      await expect(authModule.logout()).resolves.toEqual({ success: true });
      expect(mockSignOut).toHaveBeenCalled();
    });

    it("returns the error that Supabase returns instead of reporting success (5.0.4 AT1)", async () => {
      mockSignOut.mockResolvedValue({ error: { message: "Network down" } });
      const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
      await expect(authModule.logout()).resolves.toEqual({ success: false, error: "Network down" });
      consoleSpy.mockRestore();
    });

    it("returns an error when signOut throws (5.0.4 AT1)", async () => {
      mockSignOut.mockRejectedValue(new Error("Fail"));
      const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
      await expect(authModule.logout()).resolves.toEqual({ success: false, error: "Fail" });
      expect(consoleSpy).toHaveBeenCalledWith("Logout failed", expect.any(Error));
      consoleSpy.mockRestore();
    });
  });

  describe("subscribeToAuth", () => {
    it("calls the subscriber once per sign-in", async () => {
      let emit: (event: string, session: unknown) => void = () => {};
      mockOnAuthStateChange.mockImplementation((handler) => {
        emit = handler;
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      });
      mockGetSession.mockResolvedValue({ data: { session: null } });
      const callback = jest.fn();
      const unsubscribe = authModule.subscribeToAuth(callback);
      await new Promise((resolve) => setTimeout(resolve, 0));
      callback.mockClear();

      const user = { id: "1", email: "a@b.com" };
      mockSignInWithPassword.mockResolvedValue({ data: { user }, error: null });
      await authModule.login("a@b.com", "pass123");
      // Supabase emits SIGNED_IN for the same sign-in.
      emit("SIGNED_IN", { user });

      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledWith({ isAuthenticated: true, user });
      unsubscribe();
    });
  });
});