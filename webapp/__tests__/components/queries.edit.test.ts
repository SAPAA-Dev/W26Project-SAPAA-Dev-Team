import { EMPTY_SITE_ABOUT } from "@/lib/sapaa/siteInfo";
import * as queries from "../../utils/supabase/sites";
import { createServerSupabase, createClient } from "../../utils/supabase/server";

jest.mock("../../utils/supabase/server", () => ({
  createServerSupabase: jest.fn(),
  createClient: jest.fn(),
}));

function mockCaller(role: string | null, approved = true) {
  const user = role === null ? null : { id: "admin-uuid", app_metadata: { role, authenticated: approved } };
  (createClient as jest.Mock).mockResolvedValue({
    auth: { getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }) },
  });
}

describe("Supabase edit site functions (US 2.0.5)", () => {
  const mockFrom = jest.fn();
  const mockRpc = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockCaller("admin");
    mockRpc.mockResolvedValue({ data: null, error: null });
    (createServerSupabase as jest.Mock).mockReturnValue({
      from: mockFrom,
      rpc: mockRpc,
    });
  });

  describe("getCounties", () => {
    it("returns sorted list of counties", async () => {
      const mockData = [
        { id: 1, county: "Brazeau County" },
        { id: 2, county: "Clearwater County" },
      ];

      mockFrom.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: mockData, error: null }),
      });

      const result = await queries.getCounties();
      expect(result).toEqual([
        { id: 1, county: "Brazeau County" },
        { id: 2, county: "Clearwater County" },
      ]);
    });

    it("returns empty array when no counties exist", async () => {
      mockFrom.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: [], error: null }),
      });

      const result = await queries.getCounties();
      expect(result).toEqual([]);
    });

    it("throws error if Supabase fails", async () => {
      mockFrom.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: null, error: { message: "Failed counties" } }),
      });

      await expect(queries.getCounties()).rejects.toThrow("Failed counties");
    });

    it("rejects a steward and reads nothing", async () => {
      mockCaller("steward");

      await expect(queries.getCounties()).rejects.toThrow("Only admins can edit sites.");
      expect(mockFrom).not.toHaveBeenCalled();
    });

    it("rejects an admin whose approval was revoked", async () => {
      mockCaller("admin", false);

      await expect(queries.getCounties()).rejects.toThrow("Only admins can edit sites.");
      expect(mockFrom).not.toHaveBeenCalled();
    });
  });

  describe("getProtectedAreaChoices", () => {
    it("returns name, fid, and type in name order", async () => {
      const mockData = [
        { id: 9, name: "Lakeland", fid: 181, area_type: "PRA" },
        { id: 10, name: "Wainwright Dunes", fid: 44, area_type: "ER" },
      ];
      const mockOrder = jest.fn().mockResolvedValue({ data: mockData, error: null });
      const mockSelect = jest.fn().mockReturnValue({ order: mockOrder });
      mockFrom.mockReturnValueOnce({ select: mockSelect });

      await expect(queries.getProtectedAreaChoices()).resolves.toEqual(mockData);
      expect(mockFrom).toHaveBeenCalledWith("protected_areas");
      expect(mockSelect).toHaveBeenCalledWith("id, name, fid, area_type");
      expect(mockOrder).toHaveBeenCalledWith("name", { ascending: true });
    });

    it("rejects a steward and reads nothing", async () => {
      mockCaller("steward");

      await expect(queries.getProtectedAreaChoices()).rejects.toThrow("Only admins can edit sites.");
      expect(mockFrom).not.toHaveBeenCalled();
    });
  });

  describe("updateSite", () => {
    function mockUpdateResponse(
      data: { id: number } | null = { id: 1 },
      error: { code?: string; message: string } | null = null,
    ) {
      const update = jest.fn().mockReturnThis();
      const eq = jest.fn().mockReturnThis();
      const is = jest.fn().mockReturnThis();
      const select = jest.fn().mockReturnThis();
      const maybeSingle = jest.fn().mockResolvedValue({ data, error });
      mockFrom.mockReturnValueOnce({ update, eq, is, select, maybeSingle });
      return { update, eq, is, select };
    }

    it("updates site name and county successfully (2.0.5 AT1, F006 AT3)", async () => {
      const query = mockUpdateResponse();
      await expect(queries.updateSite(1, "New Name", 5, null, { isActive: false })).resolves.toEqual({ ok: true });
      expect(mockFrom).toHaveBeenCalledWith("sites_pa");
      expect(query.update).toHaveBeenCalledWith({
        namesite: "New Name", ab_county: 5, protected_area_id: null, is_active: false,
      });
      expect(query.eq).toHaveBeenCalledWith("id", 1);
      expect(query.is).toHaveBeenCalledWith("archived_at", null);
      expect(query.select).toHaveBeenCalledWith("id");
      expect(mockRpc).toHaveBeenCalledWith("link_sites_to_protected_areas", { p_link: false });
    });

    it("updates site with null county", async () => {
      const { update } = mockUpdateResponse();
      await expect(queries.updateSite(1, "Name", null)).resolves.toEqual({ ok: true });
      expect(update).toHaveBeenCalledWith({ namesite: "Name", ab_county: null, protected_area_id: null });
    });

    it("US 2.0.5: trims the site name before saving (L17)", async () => {
      const { update } = mockUpdateResponse();
      await queries.updateSite(1, "  New Name  ", 5);
      expect(update).toHaveBeenCalledWith({ namesite: "New Name", ab_county: 5, protected_area_id: null });
    });

    it("(#689, 2.0.5 AT1) accepts a rename with 200 characters after trimming", async () => {
      const { update } = mockUpdateResponse();
      const name = "A".repeat(200);
      await expect(queries.updateSite(1, ` ${name} `, 5)).resolves.toEqual({ ok: true });
      expect(update).toHaveBeenCalledWith({ namesite: name, ab_county: 5, protected_area_id: null });
    });

    it("US 2.0.5: refuses a blank name without touching the database (L17)", async () => {
      await expect(queries.updateSite(1, "   ", 5)).resolves.toEqual({ ok: false, error: "Site name is required." });
      expect(mockFrom).not.toHaveBeenCalled();
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it.each([false, true])("(#689, 2.0.5 AT1) allows other edits with an unchanged long name=%s", async (unchanged) => {
      const name = "A".repeat(201);
      const update = jest.fn().mockReturnThis();
      const read = {
        select: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        update,
        maybeSingle: jest.fn().mockResolvedValue({ data: { id: 1, namesite: unchanged ? ` ${name} ` : "Old name" }, error: null }),
      };
      mockFrom.mockReturnValue(read);

      const result = await queries.updateSite(1, name, 5);
      if (unchanged) {
        expect(result).toEqual({ ok: true });
        expect(update).toHaveBeenCalledWith({ ab_county: 5, protected_area_id: null });
      } else {
        expect(result).toEqual({ ok: false, error: "Site name must be at most 200 characters." });
        expect(update).not.toHaveBeenCalled();
      }
    });

    it("saves the selected protected area", async () => {
      const { update } = mockUpdateResponse();
      await expect(queries.updateSite(1, "Name", null, 9)).resolves.toEqual({ ok: true });
      expect(update).toHaveBeenCalledWith({ namesite: "Name", ab_county: null, protected_area_id: 9 });
      expect(mockRpc).toHaveBeenCalledWith("link_sites_to_protected_areas", { p_link: false });
    });

    it("stays ok when the site link lookup fails", async () => {
      mockUpdateResponse();
      mockRpc.mockResolvedValue({ data: null, error: { message: "permission denied" } });
      await expect(queries.updateSite(1, "Name", null, 9)).resolves.toEqual({ ok: true });
    });

    it("stays ok when the site link request rejects", async () => {
      mockUpdateResponse();
      mockRpc.mockRejectedValue(new Error("network down"));
      await expect(queries.updateSite(1, "Name", null, 9)).resolves.toEqual({ ok: true });
    });

    it("explains a protected area that is already linked", async () => {
      mockUpdateResponse(null, {
        code: "23505", message: 'duplicate key value violates unique constraint "sites_pa_protected_area_id_key"',
      });
      await expect(queries.updateSite(1, "Name", null, 9)).resolves.toEqual({
        ok: false, error: "That protected area is already linked to a site.",
      });
    });

    it("(2.0.2 AT2) explains a name that another site already has, on the edit path", async () => {
      mockUpdateResponse(null, {
        code: "23505", message: 'duplicate key value violates unique constraint "sites_pa_namesite_key"',
      });
      await expect(queries.updateSite(1, "Name", null)).resolves.toEqual({
        ok: false, error: "A site with this name already exists.",
      });
    });

    it("(#553) does not report a primary key clash on edit as a duplicate name", async () => {
      mockUpdateResponse(null, {
        code: "23505", message: 'duplicate key value violates unique constraint "sites_pa_pkey"',
      });
      const result = await queries.updateSite(1, "Name", null);
      expect(result).toEqual({ ok: false, error: expect.stringContaining("database ID conflict") });
    });

    it("explains a missing protected area", async () => {
      mockUpdateResponse(null, { code: "23503", message: "foreign key" });
      await expect(queries.updateSite(1, "Name", null, 9)).resolves.toEqual({
        ok: false, error: "The selected protected area does not exist.",
      });
    });

    it("(F006 AT3) explains a missing county and stops after the refused update", async () => {
      mockUpdateResponse(null, { code: "23503", message: 'foreign key "sites_pa_ab_county_fkey"' });
      await expect(queries.updateSite(1, "Name", 5)).resolves.toEqual({
        ok: false, error: "The selected county does not exist. Choose another county.",
      });
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it.each([0, -1, 1.5, "5"])("(F006 AT3) refuses an invalid county ID %s before any write", async (countyId) => {
      await expect(queries.updateSite(1, "Name", countyId as number)).resolves.toEqual({
        ok: false, error: "Choose a valid county.",
      });
      expect(mockFrom).not.toHaveBeenCalled();
    });

    it("(F006 AT3) reports failure when the site no longer exists or is archived", async () => {
      mockUpdateResponse(null);
      await expect(queries.updateSite(1, "Name", 5)).resolves.toEqual({
        ok: false, error: "This site is missing or archived.",
      });
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it("returns the database error instead of throwing it (2.0.5 AT4, F006 AT3, F006 AT4)", async () => {
      mockUpdateResponse(null, { message: "Update failed" });
      await expect(queries.updateSite(1, "Name", 5, null, { aboutArea: EMPTY_SITE_ABOUT })).resolves.toEqual({
        ok: false, error: "Update failed",
      });
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it("(F006 AT4) stores a cleared description explicitly with the other content", async () => {
      const { update } = mockUpdateResponse();
      const aboutArea = {
        ...EMPTY_SITE_ABOUT,
        summary: "   ",
        sourceName: "SAPAA Stewards",
        sourceUrl: "https://sapaastewards.com/",
        lastChecked: "2026-10-17",
        highlights: [{ kind: "access" as const, text: "  Walking trails  " }],
      };
      await expect(queries.updateSite(1, "Name", 5, null, { aboutArea })).resolves.toEqual({ ok: true });
      expect(update).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledWith(expect.objectContaining({
        ab_county: 5,
        about_area: { ...aboutArea, summary: "", highlights: [{ kind: "access", text: "Walking trails" }] },
      }));
    });

    it("(F006 AT4) refuses a source link with an unsafe scheme before any write", async () => {
      await expect(queries.updateSite(1, "Name", 5, null, {
        aboutArea: { ...EMPTY_SITE_ABOUT, sourceUrl: "javascript:void(0)" },
      })).resolves.toEqual({ ok: false, error: "Enter a source link that starts with http:// or https://." });
      expect(mockFrom).not.toHaveBeenCalled();
    });

    it("rejects a steward and writes nothing (2.0.5 AT2, F006 AT3, F006 AT4)", async () => {
      mockCaller("steward");

      await expect(queries.updateSite(1, "Name", 5, null, { aboutArea: EMPTY_SITE_ABOUT })).resolves.toEqual({ ok: false, error: "Only admins can edit sites." });
      expect(mockFrom).not.toHaveBeenCalled();
    });

    it("rejects an admin whose approval was revoked (F006 AT3, F006 AT4)", async () => {
      mockCaller("admin", false);

      await expect(queries.updateSite(1, "Name", 5, null, { aboutArea: EMPTY_SITE_ABOUT })).resolves.toEqual({ ok: false, error: "Only admins can edit sites." });
      expect(mockFrom).not.toHaveBeenCalled();
    });
  });
});
