jest.mock("next/server", () => ({
  NextResponse: {
    json: jest.fn((body, init) => ({
      status: init?.status ?? 200,
      json: async () => body,
    })),
  },
}));

import { GET } from "@/app/api/user-gallery/sir-upload/route";
import { createClient, createServerSupabase } from "@/utils/supabase/server";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

jest.mock("@/utils/supabase/server", () => ({
  createClient: jest.fn(),
  createServerSupabase: jest.fn(),
}));

jest.mock("@aws-sdk/client-s3", () => ({
  S3Client: jest.fn().mockImplementation(() => ({})),
  GetObjectCommand: jest.fn().mockImplementation((input) => ({ input })),
}));

jest.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: jest.fn(),
}));

const steward = {
  id: "user-1",
  app_metadata: { role: "user", authenticated: true },
};

const admin = {
  id: "admin-1",
  app_metadata: { role: "admin", authenticated: true },
};

function attachment(
  id: string,
  responseId: string,
  ownerId: string,
  siteId: string,
  answers: { question_id: string; is_hidden: boolean }[] = []
) {
  return {
    id,
    response_id: responseId,
    question_id: "27",
    caption: "A photo",
    identifier: "Photo-01",
    date: "2026-01-31",
    storage_key: `inspections/${siteId}/${responseId}/27/file-${id}.jpg`,
    content_type: "image/jpeg",
    file_size_bytes: 1024,
    filename: `file-${id}.jpg`,
    site_id: siteId,
    form_responses: {
      archived_at: null,
      is_active: true,
      user_id: ownerId,
      answers,
    },
  };
}

/** The answer row that hides question 27, the question of every attachment in these tests. */
const hiddenQuestion = [{ question_id: "27", is_hidden: true }];

function queryChain(result: { data: unknown; error: unknown }) {
  const chain = {
    select: jest.fn(),
    is: jest.fn(),
    eq: jest.fn(),
    in: jest.fn(),
    order: jest.fn().mockResolvedValue(result),
  };
  chain.select.mockReturnValue(chain);
  chain.is.mockReturnValue(chain);
  chain.eq.mockReturnValue(chain);
  chain.in.mockReturnValue(chain);
  return chain;
}

function sitesChain(result: { data: unknown; error: unknown }) {
  const chain = {
    select: jest.fn(),
    in: jest.fn().mockResolvedValue(result),
  };
  chain.select.mockReturnValue(chain);
  return chain;
}

describe("GET /api/user-gallery/sir-upload", () => {
  const mockGetUser = jest.fn();
  const mockFrom = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    (createClient as jest.Mock).mockResolvedValue({
      auth: { getUser: mockGetUser },
    });
    (createServerSupabase as jest.Mock).mockReturnValue({ from: mockFrom });
  });

  function mockTables(
    attachments: ReturnType<typeof queryChain>,
    sites: ReturnType<typeof sitesChain>
  ) {
    mockFrom.mockImplementation((table: string) => {
      if (table === "attachments") return { select: attachments.select };
      if (table === "sites_pa") return { select: sites.select };
      throw new Error(`Unexpected table: ${table}`);
    });
  }

  it("(#369 AC3) returns 401 if user is not authenticated", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body).toEqual({ error: "Unauthorized" });
  });

  it("(#369 AC3) returns 401 if auth throws an error", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: null },
      error: { message: "Auth failed" },
    });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body).toEqual({ error: "Unauthorized" });
  });

  it("(#369 AC3) returns 403 for an approved check that is false", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", app_metadata: { role: "user", authenticated: false } } },
      error: null,
    });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body).toEqual({ error: "Forbidden" });
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("(#369 AC1) a steward gets only the photos of reports they submitted", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const attachments = queryChain({
      data: [attachment("14", "3226", steward.id, "207")],
      error: null,
    });
    const sites = sitesChain({
      data: [{ id: "207", namesite: "Riverlot 56 (NA)" }],
      error: null,
    });
    mockTables(attachments, sites);
    (getSignedUrl as jest.Mock).mockResolvedValueOnce("https://signed-url.example.com/file1.jpg");

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    // The owner filter only limits the parent rows when the embed is an inner join.
    expect(attachments.select).toHaveBeenCalledWith(expect.stringContaining("form_responses!inner"));
    expect(attachments.eq).toHaveBeenCalledWith("form_responses.is_active", true);
    expect(attachments.eq).toHaveBeenCalledWith("form_responses.user_id", "user-1");
    expect(attachments.in).toHaveBeenCalledWith("content_type", [
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);
    expect(attachments.is).toHaveBeenCalledWith("form_responses.archived_at", null);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe("14");
  });

  it("(#369 AC1) an admin gets the photos of every report", async () => {
    mockGetUser.mockResolvedValue({ data: { user: admin }, error: null });

    const attachments = queryChain({
      data: [
        attachment("14", "3226", steward.id, "207"),
        attachment("15", "3227", "user-2", "208"),
      ],
      error: null,
    });
    const sites = sitesChain({
      data: [
        { id: "207", namesite: "Riverlot 56 (NA)" },
        { id: "208", namesite: "Clyde Fen" },
      ],
      error: null,
    });
    mockTables(attachments, sites);
    (getSignedUrl as jest.Mock)
      .mockResolvedValueOnce("https://signed-url.example.com/file1.jpg")
      .mockResolvedValueOnce("https://signed-url.example.com/file2.jpg");

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(attachments.eq).not.toHaveBeenCalledWith("form_responses.user_id", expect.anything());
    expect(body.items).toHaveLength(2);
  });

  it("(#369 AC2) keeps the archived and deactivated report filters", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const attachments = queryChain({ data: [], error: null });
    const sites = sitesChain({ data: [], error: null });
    mockTables(attachments, sites);

    await GET();

    expect(attachments.is).toHaveBeenCalledWith("form_responses.archived_at", null);
    expect(attachments.eq).toHaveBeenCalledWith("form_responses.is_active", true);
  });

  it("(#369 AC2) an admin gets another user's hidden photo with the hidden flag", async () => {
    mockGetUser.mockResolvedValue({ data: { user: admin }, error: null });

    const attachments = queryChain({
      data: [attachment("16", "3228", "user-2", "208", hiddenQuestion)],
      error: null,
    });
    const sites = sitesChain({
      data: [{ id: "208", namesite: "Clyde Fen" }],
      error: null,
    });
    mockTables(attachments, sites);
    (getSignedUrl as jest.Mock).mockResolvedValueOnce("https://signed-url.example.com/hidden.jpg");

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toMatchObject({ id: "16", is_hidden: true });
  });

  it("(#369 AC2) the report owner gets their own hidden photo with the hidden flag", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const attachments = queryChain({
      data: [attachment("17", "3229", steward.id, "207", hiddenQuestion)],
      error: null,
    });
    const sites = sitesChain({
      data: [{ id: "207", namesite: "Riverlot 56 (NA)" }],
      error: null,
    });
    mockTables(attachments, sites);
    (getSignedUrl as jest.Mock).mockResolvedValueOnce("https://signed-url.example.com/own-hidden.jpg");

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toMatchObject({ id: "17", is_hidden: true });
  });

  it("(#369 AC2) drops a hidden photo of another user from a steward gallery", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const attachments = queryChain({
      data: [
        attachment("18", "3230", "user-2", "208", hiddenQuestion),
        attachment("19", "3231", steward.id, "207"),
      ],
      error: null,
    });
    const sites = sitesChain({
      data: [
        { id: "207", namesite: "Riverlot 56 (NA)" },
        { id: "208", namesite: "Clyde Fen" },
      ],
      error: null,
    });
    mockTables(attachments, sites);
    (getSignedUrl as jest.Mock).mockResolvedValueOnce("https://signed-url.example.com/own.jpg");

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe("19");
    expect(body.items[0].is_hidden).toBeUndefined();
  });

  it("filters out items when signed URL generation fails", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const attachments = queryChain({
      data: [
        attachment("14", "3226", steward.id, "207"),
        attachment("15", "3227", steward.id, "208"),
      ],
      error: null,
    });
    const sites = sitesChain({
      data: [
        { id: "207", namesite: "Riverlot 56 (NA)" },
        { id: "208", namesite: "Clyde Fen" },
      ],
      error: null,
    });
    mockTables(attachments, sites);
    (getSignedUrl as jest.Mock)
      .mockResolvedValueOnce("https://signed-url.example.com/file1.jpg")
      .mockRejectedValueOnce(new Error("S3 failed"));

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe("14");
  });

  it("returns 500 if attachments query fails", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const attachments = queryChain({
      data: null,
      error: { message: "Failed to fetch attachments" },
    });
    const sites = sitesChain({ data: [], error: null });
    mockTables(attachments, sites);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body).toEqual({ error: "Failed to fetch attachments" });
  });

  it("returns 500 if sites query fails", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const attachments = queryChain({
      data: [attachment("14", "3226", steward.id, "207")],
      error: null,
    });
    const sites = sitesChain({
      data: null,
      error: { message: "Failed to fetch sites" },
    });
    mockTables(attachments, sites);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body).toEqual({ error: "Failed to fetch sites" });
  });

  it("returns 500 on unexpected exception", async () => {
    mockGetUser.mockRejectedValue(new Error("Unexpected auth crash"));

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body).toEqual({ error: "Failed to load gallery" });
  });
});
