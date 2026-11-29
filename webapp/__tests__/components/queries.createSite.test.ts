import { EMPTY_SITE_ABOUT } from "@/lib/sapaa/siteInfo";
import * as queries from "../../utils/supabase/sites";
import { createServerSupabase, createClient } from "../../utils/supabase/server";

jest.mock("../../utils/supabase/server", () => ({
  createServerSupabase: jest.fn(),
  createClient: jest.fn(),
}));

function mockCaller(role: string, approved = true) {
  (createClient as jest.Mock).mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: { id: "user-uuid", app_metadata: { role, authenticated: approved } } },
        error: null,
      }),
    },
  });
}

describe("createSite and findSitesWithName (US 2.0.2)", () => {
  const mockFrom = jest.fn();
  const mockRpc = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockCaller("admin");
    mockRpc.mockResolvedValue({ data: null, error: null });
    (createServerSupabase as jest.Mock).mockReturnValue({ from: mockFrom, rpc: mockRpc });
  });

  it("createSite rejects a steward and touches nothing (2.0.2 AT4)", async () => {
    mockCaller("steward");

    await expect(queries.createSite("New Site", null)).resolves.toEqual({ ok: false, error: "Only admins can edit sites." });
    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("findSitesWithName rejects a steward and touches nothing (2.0.2 AT4)", async () => {
    mockCaller("steward");

    await expect(queries.findSitesWithName("New Site")).rejects.toThrow("Only admins can edit sites.");
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("createSite rejects an admin whose approval was revoked (2.0.2 AT4)", async () => {
    mockCaller("admin", false);

    await expect(queries.createSite("New Site", null)).resolves.toEqual({ ok: false, error: "Only admins can edit sites." });
    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("createSite saves a trimmed, active site with its county (2.0.3 AT5)", async () => {
    const mockInsert = jest.fn().mockResolvedValue({ error: null });
    mockFrom.mockReturnValue({ insert: mockInsert });

    await expect(queries.createSite("  New Site  ", 3)).resolves.toEqual({ ok: true });

    expect(mockFrom).toHaveBeenCalledWith("sites_pa");
    expect(mockInsert).toHaveBeenCalledWith({
      namesite: "New Site",
      ab_county: 3,
      is_active: true,
      protected_area_id: null,
    });
    expect(mockRpc).toHaveBeenCalledWith("link_sites_to_protected_areas", { p_link: true });
  });

  it("(F006 AT4) saves About this area when an admin adds a site", async () => {
    const insert = jest.fn().mockResolvedValue({ error: null });
    mockFrom.mockReturnValueOnce({ insert });
    const aboutArea = { ...EMPTY_SITE_ABOUT, summary: "The entrance is on the east side." };
    await expect(queries.createSite("New site", 3, null, aboutArea)).resolves.toEqual({ ok: true });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ about_area: aboutArea }));
  });

  it("(F006 AT4) refuses About this area from an unapproved admin", async () => {
    mockCaller("admin", false);
    await expect(queries.createSite("New site", 3, null, { ...EMPTY_SITE_ABOUT, summary: "New content" }))
      .resolves.toEqual({ ok: false, error: "Only admins can edit sites." });
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("createSite refuses an empty name without touching the database (2.0.2 AT3)", async () => {
    await expect(queries.createSite("   ", null)).resolves.toEqual({ ok: false, error: "Site name is required." });
    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("(#689, 2.0.2 AT3) saves 200 trimmed characters and refuses 201 before inserting", async () => {
    const name = "A".repeat(200);
    const insert = jest.fn().mockResolvedValue({ error: null });
    mockFrom.mockReturnValue({ insert });

    await expect(queries.createSite(`  ${name}  `, null)).resolves.toEqual({ ok: true });
    await expect(queries.createSite(`${name}B`, null)).resolves.toEqual({ ok: false, error: "Site name must be at most 200 characters." });
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ namesite: name }));
  });

  it("createSite saves the selected protected area (2.0.2 AT1)", async () => {
    const mockInsert = jest.fn().mockResolvedValue({ error: null });
    mockFrom.mockReturnValue({ insert: mockInsert });

    await queries.createSite("Lakeland Site", null, 9);

    expect(mockInsert).toHaveBeenCalledWith({
      namesite: "Lakeland Site",
      ab_county: null,
      is_active: true,
      protected_area_id: 9,
    });
    expect(mockRpc).toHaveBeenCalledWith("link_sites_to_protected_areas", { p_link: true });
  });

  it("createSite refuses a protected area id that is not a positive integer (2.0.2 AT1)", async () => {
    await expect(queries.createSite("New Site", null, 1.5)).resolves.toEqual({ ok: false, error: "The protected area is not valid." });
    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("createSite explains a missing protected area (2.0.2 AT1)", async () => {
    mockFrom.mockReturnValue({
      insert: jest.fn().mockResolvedValue({ error: { code: "23503", message: "foreign key" } }),
    });

    await expect(queries.createSite("Lakeland Site", null, 9)).resolves.toEqual({ ok: false, error: "The selected protected area does not exist." });
  });

  it("createSite explains a protected area that is already linked (2.0.2 AT1)", async () => {
    mockFrom.mockReturnValue({
      insert: jest.fn().mockResolvedValue({
        error: { code: "23505", message: 'duplicate key value violates unique constraint "sites_pa_protected_area_id_key"' },
      }),
    });

    await expect(queries.createSite("Lakeland Site", null, 9)).resolves.toEqual({ ok: false, error: "That protected area is already linked to a site." });
  });

  it("createSite explains a duplicate name (2.0.2 AT2)", async () => {
    mockFrom.mockReturnValue({
      insert: jest.fn().mockResolvedValue({
        error: { code: "23505", message: 'duplicate key value violates unique constraint "sites_pa_namesite_key"' },
      }),
    });

    await expect(queries.createSite("Bilby NA", null)).resolves.toEqual({ ok: false, error: "A site with this name already exists." });
  });

  it("createSite does not blame the name when the site ID counter is behind (#553)", async () => {
    mockFrom.mockReturnValue({
      insert: jest.fn().mockResolvedValue({
        error: { code: "23505", message: 'duplicate key value violates unique constraint "sites_pa_pkey"' },
      }),
    });

    const result = await queries.createSite("Lois Hole – Enjoy Centre portion", null);

    expect(result).toEqual({
      ok: false,
      error: "The site could not be saved because of a database ID conflict. Ask a developer to resync the site ID counter.",
    });
    expect(result).not.toEqual(expect.objectContaining({ error: "A site with this name already exists." }));
  });

  it("createSite stays ok when the site link lookup fails", async () => {
    mockFrom.mockReturnValue({ insert: jest.fn().mockResolvedValue({ error: null }) });
    mockRpc.mockResolvedValue({ data: null, error: { message: "permission denied" } });

    await expect(queries.createSite("New Site", null)).resolves.toEqual({ ok: true });
  });

  it("createSite stays ok when the site link request rejects", async () => {
    mockFrom.mockReturnValue({ insert: jest.fn().mockResolvedValue({ error: null }) });
    mockRpc.mockRejectedValue(new Error("network down"));

    await expect(queries.createSite("New Site", null)).resolves.toEqual({ ok: true });
  });

  it("findSitesWithName warns on the same name, ignoring case (2.0.2 AT2)", async () => {
    mockFrom.mockReturnValue({
      select: jest.fn().mockResolvedValue({ data: [{ namesite: "Bilby NA" }, { namesite: "Elk Island" }], error: null }),
    });

    await expect(queries.findSitesWithName(" bilby na ")).resolves.toEqual(["Bilby NA"]);
  });

  it("findSitesWithName warns when one name contains the other (2.0.2 AT2)", async () => {
    mockFrom.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        data: [{ namesite: "Bilby Natural Area" }, { namesite: "Wagner Natural Area" }],
        error: null,
      }),
    });

    await expect(queries.findSitesWithName("Bilby")).resolves.toEqual(["Bilby Natural Area"]);
    await expect(queries.findSitesWithName("Bilby Natural Area East")).resolves.toEqual(["Bilby Natural Area"]);
  });

  it("findSitesWithName ignores containment for very short names (2.0.2 AT2)", async () => {
    mockFrom.mockReturnValue({
      select: jest.fn().mockResolvedValue({ data: [{ namesite: "Elk Island" }], error: null }),
    });

    await expect(queries.findSitesWithName("Elk")).resolves.toEqual([]);
  });

  it("findSitesWithName returns nothing for an empty name (2.0.2 AT2)", async () => {
    await expect(queries.findSitesWithName("  ")).resolves.toEqual([]);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("getSiteSuggestions rejects a steward and touches nothing (2.0.2 AT6)", async () => {
    mockCaller("steward");

    await expect(queries.getSiteSuggestions()).rejects.toThrow("Only admins can edit sites.");
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("getSiteSuggestions returns map areas that are not sites yet, once each, sorted (2.0.2 AT6)", async () => {
    mockFrom.mockImplementation((table: string) => ({
      select: jest.fn().mockResolvedValue(
        table === "protected_areas"
          ? {
              data: [
                { name: "Wagner", folder: "Natural Areas (OC)" },
                { name: "Bilby", folder: "Natural Areas (OC)" },
                { name: "Alexo", folder: "Provincial Recreation Areas" },
                { name: "Alexo", folder: "Protective Notations (PNT)" },
              ],
              error: null,
            }
          : { data: [{ namesite: "WAGNER" }], error: null }
      ),
    }));

    await expect(queries.getSiteSuggestions()).resolves.toEqual([
      { name: "Alexo", category: "Provincial Recreation Areas" },
      { name: "Bilby", category: "Natural Areas (OC)" },
    ]);
  });


});
