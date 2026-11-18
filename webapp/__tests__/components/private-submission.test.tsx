import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import NewReportPage from "../../app/detail/[namesite]/new-report/page";
import * as formsQueries from "@/utils/supabase/forms";
import * as usersQueries from "@/utils/supabase/users";
import * as reportsQueries from "@/utils/supabase/reports";
import * as sitesQueries from "@/utils/supabase/sites";
import * as mediaQueries from "@/utils/supabase/media";
import { uploadSiteInspectionAnswers, addSiteInspectionReport } from "@/utils/supabase/reports";
import { getQuestionsOnline, getQuestionResponseType } from "@/utils/supabase/forms";

const PRIVATE = {
  uid:    "uid-123",
  email:  "visitor@example.com",
  name:   "Jane Visitor",
  role:   "visitor",
  avatar: "https://example.com/avatar.jpg",
} as const;

const ALLOWED_ANSWER_KEYS = new Set([
  "response_id",
  "question_id",
  "obs_value",
  "obs_comm",
  "is_hidden",
]);



jest.mock("next/navigation", () => ({
  useParams:   () => ({ namesite: "Elk%20Island" }),
  useRouter:   () => ({ back: jest.fn(), push: jest.fn() }),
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
      typeof href === "object" && href !== null ? href.pathname ?? "/" : href;
    return <a href={resolvedHref}>{children}</a>;
  },
}));


jest.mock("@/utils/supabase/forms", () => ({
  getQuestionsOnline:          jest.fn().mockResolvedValue([]),
  getQuestionResponseType:     jest.fn().mockResolvedValue([]),
  getDateOfVisitQuestionId:    jest.fn().mockResolvedValue(21),
}));
jest.mock("@/utils/supabase/users", () => ({
  isSteward:                   jest.fn().mockResolvedValue(true), // skip popup by default
  getCurrentUserUid:           jest.fn().mockResolvedValue("uid-123"),
}));
jest.mock("@/utils/supabase/reports", () => ({
  addSiteInspectionReport:     jest.fn().mockResolvedValue({ id: 99 }),
  completeSiteInspectionSubmission: jest.fn(),
  uploadSiteInspectionAnswers: jest.fn().mockResolvedValue({}),
  rollbackSiteInspectionSubmission: jest.fn().mockResolvedValue({}),
}));
jest.mock("@/utils/supabase/sites", () => ({
  getSitesOnline:              jest.fn().mockResolvedValue([]),
  getCurrentSiteId:            jest.fn().mockResolvedValue("site-456"),
}));
jest.mock("@/utils/supabase/media", () => ({
  insertInspectionAttachments: jest.fn().mockResolvedValue({}),
}));

jest.mock("@/utils/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: {
          user: {
            id:            "uid-123",
            email:         "visitor@example.com",
            app_metadata: {
              role: "visitor",
            },
            user_metadata: {
              full_name:  "Jane Visitor",
              avatar_url: "https://example.com/avatar.jpg",
            },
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

afterAll(() => {
  jest.restoreAllMocks();
});

// Clear mock call history between tests
beforeEach(() => {
  Object.values({ ...formsQueries, ...usersQueries, ...reportsQueries, ...sitesQueries, ...mediaQueries }).forEach((fn: unknown) => {
    if (jest.isMockFunction(fn)) fn.mockClear();
  });
});

async function submitForm() {
  const questions = [
    {
      id: 1,
      title: "General observation",
      text: null,
      question_type: "text",
      section: 4,
      answers: [],
      formorder: 1,
      is_required: false,
    },
  ];

  // page.tsx and MainContent.tsx both call this
  (getQuestionsOnline as jest.Mock).mockResolvedValue(questions);

  (getQuestionResponseType as jest.Mock).mockResolvedValue([
    { question_id: 1, obs_value: 1, obs_comm: 0 },
  ]);

  render(<NewReportPage />);

  await waitFor(() =>
    expect(screen.queryByText(/loading inspection form/i)).not.toBeInTheDocument()
  );

  await waitFor(() =>
    expect(screen.queryByText(/loading questions/i)).not.toBeInTheDocument()
  );

  // Fill the text question so answersArray is not empty
  const input = await screen.findByTestId("question-input-1");
  await userEvent.type(input, "Test answer");

  const submitBtn = screen.getByRole("button", { name: /review & submit/i });
  expect(submitBtn).toBeEnabled();
  await userEvent.click(submitBtn);

  await waitFor(() =>
    expect(uploadSiteInspectionAnswers as jest.Mock).toHaveBeenCalled()
  );

  const rows: Record<string, unknown>[] =
    (uploadSiteInspectionAnswers as jest.Mock).mock.calls[0][0];

  return rows;
}

function allStringValues(rows: Record<string, unknown>[]): string[] {
  return rows.flatMap(row =>
    Object.values(row).filter((v): v is string => typeof v === "string")
  );
}

describe("Private user info – never submitted to the database", () => {


  describe("Payload shape", () => {
    it("uploadSiteInspectionAnswers receives an array", async () => {
      const rows = await submitForm();
      expect(Array.isArray(rows)).toBe(true);
    });

    it("every row contains only the allowed answer columns", async () => {
      const rows = await submitForm();

      rows.forEach((row, i) => {
        const extraKeys = Object.keys(row).filter(k => !ALLOWED_ANSWER_KEYS.has(k));
        expect(extraKeys).toHaveLength(0);
        if (extraKeys.length > 0) {
          throw new Error(
            `Row ${i} contains unexpected keys: ${extraKeys.join(", ")}`
          );
        }
      });
    });

    it("no row contains a key named 'email'", async () => {
      const rows = await submitForm();
      rows.forEach(row => expect(row).not.toHaveProperty("email"));
    });

    it("no row contains a key named 'name'", async () => {
      const rows = await submitForm();
      rows.forEach(row => expect(row).not.toHaveProperty("name"));
    });

    it("no row contains a key named 'role'", async () => {
      const rows = await submitForm();
      rows.forEach(row => expect(row).not.toHaveProperty("role"));
    });

    it("no row contains a key named 'uid' or 'user_id' or 'userId'", async () => {
      const rows = await submitForm();
      rows.forEach(row => {
        expect(row).not.toHaveProperty("uid");
        expect(row).not.toHaveProperty("user_id");
        expect(row).not.toHaveProperty("userId");
      });
    });

    it("no row contains a key named 'avatar' or 'avatar_url'", async () => {
      const rows = await submitForm();
      rows.forEach(row => {
        expect(row).not.toHaveProperty("avatar");
        expect(row).not.toHaveProperty("avatar_url");
      });
    });
  });

  it("saves the answer as hidden when the steward selects the privacy option", async () => {
    const questions = [{
      id: 1,
      title: "General observation",
      text: null,
      question_type: "text",
      section: 4,
      answers: [],
      formorder: 1,
      is_required: false,
    }];
    (getQuestionsOnline as jest.Mock).mockResolvedValue(questions);
    (getQuestionResponseType as jest.Mock).mockResolvedValue([
      { question_id: 1, obs_value: 1, obs_comm: 0 },
    ]);

    render(<NewReportPage />);
    const input = await screen.findByTestId("question-input-1");
    await userEvent.type(input, "Private observation");
    await userEvent.click(screen.getByRole("checkbox", { name: /hide answer from other stewards/i }));
    await userEvent.click(screen.getByRole("button", { name: /review & submit/i }));

    await waitFor(() => expect(uploadSiteInspectionAnswers).toHaveBeenCalled());
    expect((uploadSiteInspectionAnswers as jest.Mock).mock.calls[0][0]).toEqual([
      expect.objectContaining({ question_id: 1, is_hidden: true }),
    ]);
  });


  describe("Payload values", () => {
    it("the user's email address does not appear in any row value", async () => {
      const rows = await submitForm();
      const strings = allStringValues(rows);
      strings.forEach(val =>
        expect(val).not.toContain(PRIVATE.email)
      );
    });

    it("the user's full name does not appear in any row value", async () => {
      const rows = await submitForm();
      const strings = allStringValues(rows);
      strings.forEach(val =>
        expect(val.toLowerCase()).not.toContain(PRIVATE.name.toLowerCase())
      );
    });

    it("the user's role does not appear in any row value", async () => {
      const rows = await submitForm();
      const strings = allStringValues(rows);
      strings.forEach(val =>
        expect(val.toLowerCase()).not.toContain(PRIVATE.role.toLowerCase())
      );
    });

    it("the user's uid does not appear in any row value", async () => {
      const rows = await submitForm();
      const strings = allStringValues(rows);
      strings.forEach(val =>
        expect(val).not.toContain(PRIVATE.uid)
      );
    });

    it("the user's avatar URL does not appear in any row value", async () => {
      const rows = await submitForm();
      const strings = allStringValues(rows);
      strings.forEach(val =>
        expect(val).not.toContain(PRIVATE.avatar)
      );
    });
  });


  describe("uid scoping", () => {
    it("the uid is not sent to addSiteInspectionReport - the server reads it from the session", async () => {
      const rows = await submitForm();

      expect(addSiteInspectionReport as jest.Mock).toHaveBeenCalledWith(
        "site-456",
        undefined 
      );

      const strings = allStringValues(rows);
      strings.forEach(val => expect(val).not.toContain(PRIVATE.uid));
    });

    it("response_id in each row is the report id - not the user uid", async () => {
      const rows = await submitForm();
      rows.forEach(row => {
        expect(row.response_id).toBe(99);
        expect(row.response_id).not.toBe(PRIVATE.uid);
      });
    });
  });
});
