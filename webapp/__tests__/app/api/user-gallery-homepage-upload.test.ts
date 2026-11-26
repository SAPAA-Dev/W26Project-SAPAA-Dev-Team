jest.mock("next/server", () => ({
  NextResponse: {
    json: jest.fn((body, init) => ({
      status: init?.status ?? 200,
      json: async () => body,
    })),
  },
}));

import { GET } from "@/app/api/user-gallery/homepage-upload/route";
import { createClient } from "@/utils/supabase/server";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

jest.mock("@/utils/supabase/server", () => ({
  createClient: jest.fn(),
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

function upload(id: number, ownerId: string, siteId: number, filename: string) {
  return {
    id,
    site_id: siteId,
    user_id: ownerId,
    date: "2026-03-17",
    photographer: "Vishal Sivakumar",
    identifier: "CMPUT401W26 Visit",
    caption: "Riverlot56 Visit with Frank Potter!",
    storage_key: `homepage-image-uploads/${siteId}/${ownerId}/${filename}`,
    filename,
    content_type: "image/jpeg",
    file_size_bytes: 111111,
  };
}

function uploadsChain(result: { data: unknown; error: unknown }) {
  const chain = {
    eq: jest.fn(),
    order: jest.fn().mockResolvedValue(result),
  };
  chain.eq.mockReturnValue(chain);
  return chain;
}

function sitesChain(result: { data: unknown; error: unknown }) {
  return { in: jest.fn().mockResolvedValue(result) };
}

describe("GET /api/user-gallery/homepage-upload", () => {
  const mockGetUser = jest.fn();
  const mockFrom = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    (createClient as jest.Mock).mockResolvedValue({
      auth: { getUser: mockGetUser },
      from: mockFrom,
    });
  });

  function mockTables(
    uploads: ReturnType<typeof uploadsChain>,
    sites: ReturnType<typeof sitesChain>
  ) {
    mockFrom.mockImplementation((table: string) => {
      if (table === "homepage_image_uploads") return { select: jest.fn().mockReturnValue(uploads) };
      if (table === "sites_pa") return { select: jest.fn().mockReturnValue(sites) };
      throw new Error(`Unexpected table: ${table}`);
    });
  }

  it("(#369 AC3) returns 401 when user is not authenticated", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body).toEqual({ error: "Unauthorized" });
  });

  it("(#369 AC3) returns 401 when auth errors", async () => {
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

  it("(#369 AC1) a steward gets only their own homepage uploads", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const uploads = uploadsChain({
      data: [upload(14, steward.id, 207, "tree.jpg")],
      error: null,
    });
    const sites = sitesChain({ data: [{ id: 207, namesite: "Riverlot 56 (NA)" }], error: null });
    mockTables(uploads, sites);
    (getSignedUrl as jest.Mock).mockResolvedValueOnce("https://signed-url.example.com/tree.jpg");

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(uploads.eq).toHaveBeenCalledWith("user_id", "user-1");
    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe(14);
  });

  it("(#369 AC1) an admin gets every homepage upload", async () => {
    mockGetUser.mockResolvedValue({ data: { user: admin }, error: null });

    const uploads = uploadsChain({
      data: [
        upload(14, steward.id, 207, "tree.jpg"),
        upload(15, "user-2", 208, "fen.jpg"),
      ],
      error: null,
    });
    const sites = sitesChain({
      data: [
        { id: 207, namesite: "Riverlot 56 (NA)" },
        { id: 208, namesite: "Clyde Fen" },
      ],
      error: null,
    });
    mockTables(uploads, sites);
    (getSignedUrl as jest.Mock)
      .mockResolvedValueOnce("https://signed-url.example.com/tree.jpg")
      .mockResolvedValueOnce("https://signed-url.example.com/fen.jpg");

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(uploads.eq).not.toHaveBeenCalledWith("user_id", expect.anything());
    expect(body.items).toHaveLength(2);
  });

  it("returns 500 when uploads query fails", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const uploads = uploadsChain({ data: null, error: { message: "DB error" } });
    const sites = sitesChain({ data: [], error: null });
    mockTables(uploads, sites);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body).toEqual({ error: "Failed to load images" }); // #559: no raw database message
  });

  it("returns empty items when no uploads exist", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const uploads = uploadsChain({ data: [], error: null });
    const sites = sitesChain({ data: [], error: null });
    mockTables(uploads, sites);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ items: [] });
    expect(getSignedUrl).not.toHaveBeenCalled();
  });

  it("returns items with signed URLs and correct fields", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const uploads = uploadsChain({
      data: [upload(14, steward.id, 207, "tree-A1B2C3D4.jpg")],
      error: null,
    });
    const sites = sitesChain({ data: [{ id: 207, namesite: "Riverlot 56 (NA)" }], error: null });
    mockTables(uploads, sites);
    (getSignedUrl as jest.Mock).mockResolvedValueOnce(
      "https://signed-url.example.com/tree.jpg"
    );

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toEqual({
      id: 14,
      site_id: 207,
      site_name: "Riverlot 56 (NA)",
      date: "2026-03-17",
      photographer: "Vishal Sivakumar",
      caption: "Riverlot56 Visit with Frank Potter!",
      identifier: "CMPUT401W26 Visit",
      filename: "tree-A1B2C3D4.jpg",
      file_size_bytes: 111111,
      imageUrl: "https://signed-url.example.com/tree.jpg",
    });
  });

  it("filters out items where signed URL generation fails", async () => {
    mockGetUser.mockResolvedValue({ data: { user: steward }, error: null });

    const uploads = uploadsChain({
      data: [
        upload(1, steward.id, 207, "good.jpg"),
        upload(2, steward.id, 207, "bad.jpg"),
      ],
      error: null,
    });
    const sites = sitesChain({ data: [{ id: 207, namesite: "Riverlot 56 (NA)" }], error: null });
    mockTables(uploads, sites);
    (getSignedUrl as jest.Mock)
      .mockResolvedValueOnce("https://signed-url.example.com/good.jpg")
      .mockRejectedValueOnce(new Error("S3 failed"));

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe(1);
  });

  it("returns 500 on unexpected auth exception", async () => {
    mockGetUser.mockRejectedValue(new Error("Unexpected auth crash"));

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body).toEqual({ error: "Failed to load images" });
  });
});
