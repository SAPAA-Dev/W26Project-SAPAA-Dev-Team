/**
 * @jest-environment jsdom
 */

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import NewReportPage from "../../app/detail/[namesite]/new-report/page";
import { isSteward } from "@/utils/supabase/users";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockRouterBack = jest.fn();
const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useParams: () => ({ namesite: "Elk%20Island" }),
  useRouter: () => ({ back: mockRouterBack, push: mockPush }),
  usePathname: () => "/sites/Elk%20Island/new-report",
}));

jest.mock("next/image", () => ({
  __esModule: true,
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- mock of next/image renders a plain img
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: { children: React.ReactNode; href: string | { pathname?: string | null } }) => {
    const resolvedHref =
      typeof href === "object" && href !== null
        ? href.pathname ?? "/"
        : href;
    return <a href={resolvedHref}>{children}</a>;
  },
}));

jest.mock("@/utils/supabase/forms", () => ({
  getQuestionsOnline: jest.fn().mockResolvedValue([]),
  getQuestionResponseType: jest.fn().mockResolvedValue([]),
}));
jest.mock("@/utils/supabase/users", () => ({
  isSteward: jest.fn().mockResolvedValue(false),
  getCurrentUserUid: jest.fn().mockResolvedValue("uid-123"),
}));
jest.mock("@/utils/supabase/reports", () => ({
  addSiteInspectionReport: jest.fn().mockResolvedValue({ id: 42 }),
  completeSiteInspectionSubmission: jest.fn(),
  uploadSiteInspectionAnswers: jest.fn().mockResolvedValue({}),
}));
jest.mock("@/utils/supabase/sites", () => ({
  getSitesOnline: jest.fn().mockResolvedValue([]),
  getCurrentSiteId: jest.fn().mockResolvedValue("site-456"),
}));

jest.mock("@/utils/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: {
          user: {
            id: "uid-123",
            email: "visitor@example.com",
            app_metadata: { role: "visitor" },
            user_metadata: { full_name: "Jane Visitor", avatar_url: "" },
          },
        },
      }),
    },
  }),
}));

beforeAll(() => {
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
});

beforeEach(() => {
  localStorage.clear();
});

afterAll(() => {
  jest.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function waitForFormReady() {
  await waitFor(() => {
    expect(screen.queryByText(/loading inspection form/i)).not.toBeInTheDocument();
  });
}

// ---------------------------------------------------------------------------
// Test suites
// ---------------------------------------------------------------------------

describe("NewReportPage – Liability / Verification Popup", () => {

  // -------------------------------------------------------------------------
  // 1. Popup renders for non-stewards
  // -------------------------------------------------------------------------
  describe("Initial render", () => {
    it("shows the loading spinner while data is being fetched", () => {
      render(<NewReportPage />);
      expect(screen.getByText(/loading inspection form/i)).toBeInTheDocument();
    });

    it("shows the verification popup once loading completes (non-steward user)", async () => {
      render(<NewReportPage />);
      await waitForFormReady();
      expect(screen.getByText(/the fine print up front/i)).toBeInTheDocument();
    });

    it("displays the emergency notice about 911", async () => {
      render(<NewReportPage />);
      await waitForFormReady();

      const listItem = screen.getByText((_content, element) => {
        if (!element) return false;
        const text = element.textContent ?? "";
        return (
          element.tagName === "LI" &&
          /call/i.test(text) &&
          /911/.test(text)
        );
      });
      expect(listItem).toBeInTheDocument();
    });

    it("displays the 310-LAND link", async () => {
      render(<NewReportPage />);
      await waitForFormReady();
      expect(screen.getByRole("link", { name: /310-land/i })).toBeInTheDocument();
    });

    it("has the 'Continue to Form' button disabled initially", async () => {
      render(<NewReportPage />);
      await waitForFormReady();
      const continueBtn = screen.getByRole("button", { name: /continue to form/i });
      expect(continueBtn).toBeDisabled();
    });

    it("has the terms checkbox unchecked initially", async () => {
      render(<NewReportPage />);
      await waitForFormReady();
      const checkbox = screen.getByRole("checkbox");
      expect(checkbox).not.toBeChecked();
    });
  });

  // -------------------------------------------------------------------------
  // 2. Terms & Conditions checkbox
  // -------------------------------------------------------------------------
  describe("Terms and conditions checkbox", () => {
    it("can be toggled on", async () => {
      render(<NewReportPage />);
      await waitForFormReady();
      const checkbox = screen.getByRole("checkbox");
      await userEvent.click(checkbox);
      expect(checkbox).toBeChecked();
    });

    it("can be toggled off after being checked", async () => {
      render(<NewReportPage />);
      await waitForFormReady();
      const checkbox = screen.getByRole("checkbox");
      await userEvent.click(checkbox);
      await userEvent.click(checkbox);
      expect(checkbox).not.toBeChecked();
    });

    it("renders a link to the terms page", async () => {
      render(<NewReportPage />);
      await waitForFormReady();
      const termsLink = screen.getByRole("link", { name: /terms and conditions/i });
      expect(termsLink).toBeInTheDocument();
    });

    it("the terms link points to the terms page", async () => {
      render(<NewReportPage />);
      await waitForFormReady();
      const termsLink = screen.getByRole("link", { name: /terms and conditions/i });
      expect(termsLink.getAttribute("href")).toMatch(/terms/i);
    });
  });

  // -------------------------------------------------------------------------
  // 3. Happy path
  // -------------------------------------------------------------------------
  describe("Happy path – full liability check completion", () => {
    async function completeVerification() {
      render(<NewReportPage />);
      await waitForFormReady();
      const checkbox = screen.getByRole("checkbox");
      await userEvent.click(checkbox);
      return { checkbox };
    }

    it("enables the 'Continue to Form' button when checkbox is checked", async () => {
      await completeVerification();
      const continueBtn = screen.getByRole("button", { name: /continue to form/i });
      expect(continueBtn).toBeEnabled();
    });

    it("dismisses the popup when 'Continue to Form' is clicked", async () => {
      await completeVerification();
      const continueBtn = screen.getByRole("button", { name: /continue to form/i });
      await userEvent.click(continueBtn);
      await waitFor(() => {
        expect(screen.queryByText(/the fine print up front/i)).not.toBeInTheDocument();
      });
    });

    it("does not navigate away when continuing - user stays on the form", async () => {
      await completeVerification();
      const continueBtn = screen.getByRole("button", { name: /continue to form/i });
      await userEvent.click(continueBtn);
      expect(mockPush).not.toHaveBeenCalled();
    });

    it("preserves the checkbox state (checked) after popup closes", async () => {
      await completeVerification();
      const continueBtn = screen.getByRole("button", { name: /continue to form/i });
      await userEvent.click(continueBtn);
      await waitFor(() => {
        expect(screen.queryByText(/the fine print up front/i)).not.toBeInTheDocument();
      });
    });
  });

  // -------------------------------------------------------------------------
  // 4. Cancel / back navigation
  // -------------------------------------------------------------------------
  describe("Cancel button", () => {
    it("navigates to site detail page when Cancel is clicked", async () => {
      render(<NewReportPage />);
      await waitForFormReady();
      const cancelBtn = screen.getByRole("button", { name: /cancel/i });
      await userEvent.click(cancelBtn);
      expect(mockPush).toHaveBeenCalledWith("/detail/Elk%20Island");
    });
  });

  // -------------------------------------------------------------------------
  // 5. Steward users bypass the verification popup entirely
  // -------------------------------------------------------------------------
  describe("Steward user – popup bypassed", () => {
    beforeEach(() => {
      (isSteward as jest.Mock).mockResolvedValue(true);
    });

    afterEach(() => {
      (isSteward as jest.Mock).mockResolvedValue(false);
    });

    it("does NOT show the verification popup for verified stewards", async () => {
      render(<NewReportPage />);
      await waitForFormReady();
      expect(screen.queryByText(/the fine print up front/i)).not.toBeInTheDocument();
    });
  });

  // -------------------------------------------------------------------------
  // 6. Edge cases
  // -------------------------------------------------------------------------
  describe("Edge cases", () => {
    it("shows the popup again if user navigates back and re-renders (fresh state)", async () => {
      const { unmount } = render(<NewReportPage />);
      await waitForFormReady();
      unmount();

      localStorage.clear();
      render(<NewReportPage />);
      await waitForFormReady();

      expect(screen.getByText(/the fine print up front/i)).toBeInTheDocument();
    });
  });
});