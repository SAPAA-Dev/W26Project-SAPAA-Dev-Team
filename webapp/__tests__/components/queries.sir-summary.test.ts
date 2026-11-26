import { getSirSummary } from "../../utils/supabase/statistics";
import { createClient, createServerSupabase } from "../../utils/supabase/server";

jest.mock("../../utils/supabase/server", () => ({
  createClient: jest.fn(),
  createServerSupabase: jest.fn(),
}));

function mockCaller(role: string | null, approved = true) {
  const user = role === null
    ? null
    : { id: "caller-id", app_metadata: { role, authenticated: approved } };

  jest.mocked(createClient).mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }),
    },
  } as never);
}

function createPagedBuilder(pages: unknown[][]) {
  let pageIndex = 0;
  const builder = {
    select: jest.fn(),
    eq: jest.fn(),
    is: jest.fn(),
    gte: jest.fn(),
    lte: jest.fn(),
    in: jest.fn(),
    order: jest.fn(),
    range: jest.fn(),
  };

  for (const method of ["select", "eq", "is", "gte", "lte", "in", "order"] as const) {
    builder[method].mockReturnValue(builder);
  }
  builder.range.mockImplementation(async () => ({
    data: pages[pageIndex++] ?? [],
    error: null,
  }));

  return builder;
}

function mockSummaryData(options?: { empty?: boolean; sites?: unknown[] }) {
  const questions = [
    { id: 13, "question key": "Q13_FirstandLastNameForGuests" },
    { id: 31, "question key": "Q31_Naturalness" },
    { id: 42, "question key": "Q42_ReasonForVisit" },
  ];
  const responses = options?.empty
    ? []
    : [
        {
          id: 1,
          inspection_date: "2026-01-01",
          created_at: "2026-01-10T18:00:00Z",
          sites_pa: { namesite: "Alpha Site" },
        },
        {
          id: 2,
          inspection_date: "2026-01-02",
          created_at: "2026-01-02T18:00:00Z",
          sites_pa: { namesite: "Alpha Site" },
        },
        {
          id: 3,
          inspection_date: "2026-01-03",
          created_at: "2026-01-03T18:00:00Z",
          sites_pa: { namesite: "Beta Site" },
        },
      ];
  const answers = options?.empty
    ? []
    : [
        { id: 1, response_id: 1, question_id: 31, obs_value: "Good", obs_comm: null },
        { id: 2, response_id: 1, question_id: 31, obs_value: "Good", obs_comm: null },
        { id: 3, response_id: 1, question_id: 42, obs_value: "Routine", obs_comm: null },
        { id: 4, response_id: 1, question_id: 13, obs_value: null, obs_comm: "Alice Steward" },
        { id: 5, response_id: 2, question_id: 31, obs_value: "Good", obs_comm: null },
        { id: 6, response_id: 2, question_id: 42, obs_value: "Routine", obs_comm: null },
        { id: 7, response_id: 2, question_id: 13, obs_value: null, obs_comm: "Bob Steward" },
        { id: 8, response_id: 3, question_id: 31, obs_value: "Poor", obs_comm: null },
        { id: 9, response_id: 3, question_id: 42, obs_value: "Research", obs_comm: null },
        { id: 10, response_id: 3, question_id: 13, obs_value: null, obs_comm: "Alice Steward" },
      ];

  if (options?.sites) responses.forEach((response, index) => Object.assign(response, { sites_pa: options.sites![index] }));
  const responseBuilder = createPagedBuilder([responses]);
  const answerBuilder = createPagedBuilder([answers]);
  const questionSelect = jest.fn().mockResolvedValue({ data: questions, error: null });
  const from = jest.fn((table: string) => {
    if (table === "questions") return { select: questionSelect };
    if (table === "form_responses") return responseBuilder;
    if (table === "answers") return answerBuilder;
    throw new Error(`Unexpected table: ${table}`);
  });

  jest.mocked(createServerSupabase).mockReturnValue({ from } as never);
  return { from, responseBuilder, answerBuilder };
}

describe("US 7.0.3 active SIR summary", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCaller("admin");
  });

  it("(7.0.3 AT1 success) returns active SIR counts for each required group", async () => {
    mockSummaryData();

    await expect(getSirSummary()).resolves.toEqual({
      totalActiveSirs: 3,
      inactiveSiteSirs: 0,
      unlistedSiteSirs: 0,
      activeSiteCount: 2,
      lastInspectionDate: "2026-01-03",
      lastRecordDate: "2026-01-10T18:00:00Z",
      bySite: [
        { label: "Alpha Site", count: 2 },
        { label: "Beta Site", count: 1 },
      ],
      bySteward: [
        { label: "Alice Steward", count: 2 },
        { label: "Bob Steward", count: 1 },
      ],
      byVisitReason: [
        { label: "Routine", count: 2 },
        { label: "Research", count: 1 },
      ],
      naturalnessSpread: [
        { label: "Good", count: 2 },
        { label: "Poor", count: 1 },
      ],
    });
  });

  it("(7.0.3 AT1 failure) returns an empty summary when no active SIR matches", async () => {
    mockSummaryData({ empty: true });

    await expect(getSirSummary()).resolves.toEqual({
      totalActiveSirs: 0,
      inactiveSiteSirs: 0,
      unlistedSiteSirs: 0,
      activeSiteCount: 0,
      lastInspectionDate: null,
      lastRecordDate: null,
      bySite: [],
      bySteward: [],
      byVisitReason: [],
      naturalnessSpread: [],
    });
  });

  it("(7.0.3 AT1 failure) excludes inactive and archived SIRs in the database query", async () => {
    const { responseBuilder } = mockSummaryData();

    await getSirSummary();

    expect(responseBuilder.eq).toHaveBeenCalledWith("is_active", true);
    expect(responseBuilder.is).toHaveBeenCalledWith("archived_at", null);
  });

  it("(#524 AT1 success) counts reports on inactive, archived and missing sites in the breakdown", async () => {
    const { responseBuilder } = mockSummaryData({
      sites: [
        { namesite: "Alpha Site", is_active: false, archived_at: null },
        { namesite: "Old Site", is_active: true, archived_at: "2026-11-01T00:00:00Z" },
        null,
      ],
    });

    await expect(getSirSummary()).resolves.toMatchObject({
      totalActiveSirs: 3,
      inactiveSiteSirs: 1,
      unlistedSiteSirs: 2,
    });
    expect(responseBuilder.select).toHaveBeenCalledWith(expect.stringContaining("sites_pa (namesite, is_active, archived_at)"));
  });

  it("(#524 AT1 failure) does not count a site with no active flag as inactive", async () => {
    mockSummaryData({
      sites: [
        { namesite: "Alpha Site", is_active: null, archived_at: null },
        { namesite: "Alpha Site", is_active: true, archived_at: null },
        { namesite: "Beta Site", is_active: true, archived_at: null },
      ],
    });

    await expect(getSirSummary()).resolves.toMatchObject({
      totalActiveSirs: 3,
      inactiveSiteSirs: 0,
      unlistedSiteSirs: 0,
    });
  });

  it("(7.0.3 AT2 success) applies both inclusive inspection-date boundaries", async () => {
    const { responseBuilder } = mockSummaryData();

    await getSirSummary("2026-01-01", "2026-01-03");

    expect(responseBuilder.gte).toHaveBeenCalledWith("inspection_date", "2026-01-01");
    expect(responseBuilder.lte).toHaveBeenCalledWith("inspection_date", "2026-01-03");
  });

  it("(7.0.3 AT2 failure) rejects an invalid or reversed date range", async () => {
    await expect(getSirSummary("2026-02-01", "2026-01-01")).rejects.toThrow(
      "The start date must not be after the end date."
    );
    await expect(getSirSummary("2026-02-30", "2026-03-01")).rejects.toThrow(
      "The start date is not valid."
    );
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it("(7.0.3 AT3 success) rejects a Steward before database access", async () => {
    mockCaller("steward");

    await expect(getSirSummary()).rejects.toThrow(
      "Only approved admins can view the active SIR summary."
    );
    expect(createServerSupabase).not.toHaveBeenCalled();
  });

  it("(7.0.3 AT3 failure) lets an approved Admin request the summary", async () => {
    const { from } = mockSummaryData({ empty: true });

    await expect(getSirSummary()).resolves.toMatchObject({ totalActiveSirs: 0 });
    expect(from).toHaveBeenCalledWith("form_responses");
  });
});
