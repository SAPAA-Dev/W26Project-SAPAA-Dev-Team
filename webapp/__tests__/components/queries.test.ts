import * as sitesQueries from "../../utils/supabase/sites";
import * as reportsQueries from "../../utils/supabase/reports";
import * as formsQueries from "../../utils/supabase/forms";
import { createClient, createServerSupabase } from "../../utils/supabase/server";

jest.mock("../../utils/supabase/server", () => ({
  createServerSupabase: jest.fn(),
  createClient: jest.fn(),
}));

describe("Supabase site functions", () => {
  const mockFrom = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (createServerSupabase as jest.Mock).mockReturnValue({
      from: mockFrom,
    });
    // The read actions check for an approved caller first (#251).
    (createClient as jest.Mock).mockResolvedValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "u1", app_metadata: { role: "steward", authenticated: true } } },
          error: null,
        }),
      },
    });
  });

  // Every filter of the sites query returns the query, which resolves to the result.
  function sitesQuery(result: unknown, is = jest.fn().mockReturnThis()) {
    return {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      or: jest.fn().mockReturnThis(),
      is,
      not: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      then: (resolve: (value: unknown) => unknown) => resolve(result),
    };
  }

  describe("getSitesOnline", () => {
    it("returns mapped sites on success", async () => {
      const mockData = [
        {
          id: 1,
          namesite: "Alpha",
          ab_county: 10,
          is_active: true,
          ab_counties: { county: "County1" },
          latest_dated: [],
          latest_undated: [{ created_at: "2025-11-30" }],
        },
        {
          id: 2,
          namesite: "Beta",
          ab_county: null,
          is_active: true,
          ab_counties: null,
          latest_dated: [],
          latest_undated: [],
        },
      ];

      const mockIs = jest.fn().mockReturnThis();
      mockFrom.mockReturnValueOnce(sitesQuery({ data: mockData, error: null }, mockIs));

      const result = await sitesQueries.getSitesOnline();

      expect(mockIs).toHaveBeenCalledWith("archived_at", null);
      expect(result).toEqual([
        { id: 1, namesite: "Alpha", county: "County1", ab_county: 10, inspectdate: "2025-11-30", is_active: true, archived_at: null },
        { id: 2, namesite: "Beta", county: null, ab_county: null, inspectdate: null, is_active: true, archived_at: null },
      ]);
    });

    it("throws error if Supabase returns error", async () => {
      mockFrom.mockReturnValueOnce(sitesQuery({ data: null, error: { message: "Failed" } }));

      await expect(sitesQueries.getSitesOnline()).rejects.toThrow("Failed");
    });
  });

  describe("getSiteByName", () => {
    it("returns site filtered by name", async () => {
      const mockData = [
        {
          id: 1,
          namesite: "Alpha",
          ab_county: 10,
          is_active: true,
          ab_counties: { county: "County1" },
          latest_undated: [{ created_at: "2025-11-30" }],
        },
      ];

      const mockIs = jest.fn().mockReturnThis();
      const query = sitesQuery({ data: mockData, error: null }, mockIs);
      mockFrom.mockReturnValueOnce(query);

      const result = await sitesQueries.getSiteByName("Alpha");
      expect(mockIs).toHaveBeenCalledWith("archived_at", null);
      expect(query.limit).toHaveBeenCalledWith(1, { referencedTable: 'latest_dated' });
      expect(query.limit).toHaveBeenCalledWith(1, { referencedTable: 'latest_undated' });
      expect(result).toEqual([{ id: 1, namesite: "Alpha", county: "County1", ab_county: 10, inspectdate: "2025-11-30", is_active: true, archived_at: null }]);
    });

    it("throws error if Supabase fails", async () => {
      mockFrom.mockReturnValueOnce(sitesQuery({ data: null, error: { message: "Error" } }));

      await expect(sitesQueries.getSiteByName("Alpha")).rejects.toThrow("Error");
    });
  });

  describe("getInspectionDetailsOnline", () => {
    it("returns mapped inspection details", async () => {
      const mockData = [
        {
          namesite: "Alpha",
          _type: "Type1",
          county: "County1",
          _naregion: "Region1",
          inspectdate: "2025-11-30",
          naturalness_score: "High",
          naturalness_details: "Some details",
          notes: "Notes here",
        },
      ];

      mockFrom.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: mockData, error: null }),
      });

      const result = await reportsQueries.getInspectionDetailsOnline("Alpha");

      expect(result).toEqual([
        {
          id: 1,
          namesite: "Alpha",
          _type: "Type1",
          county: "County1",
          _naregion: "Region1",
          inspectdate: "2025-11-30",
          naturalness_score: "High",
          naturalness_details: "Some details",
          notes: "Notes here",
        },
      ]);
    });

    it("throws error if Supabase fails", async () => {
      mockFrom.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: null, error: { message: "Failed" } }),
      });

      await expect(reportsQueries.getInspectionDetailsOnline("Alpha")).rejects.toThrow("Failed");
    });
  });

  describe("getQuestionsOnline", () => {
    it("queries active questions and maps is_required values (W26 US 1.0.25 AT1, AT2, AT4, AT5)", async () => {
      const mockData = [
        {
          id: 1,
          subtext: "Required question",
          question_type: "text",
          is_required: true,
          section_id: 6,
          form_question: "Question 1",
          question_options: [{ option_text: "A" }],
          question_keys: { formorder: 1 },
          form_sections: { title: "S1", description: "D1", header: "H1" },
        },
        {
          id: 2,
          subtext: "Optional question",
          question_type: "option",
          is_required: false,
          section_id: 6,
          form_question: "Question 2",
          question_options: [{ option_text: "B" }],
          question_keys: { formorder: 2 },
          form_sections: { title: "S1", description: "D1", header: "H1" },
        },
        {
          id: 3,
          subtext: "Null required flag",
          question_type: "text",
          is_required: null,
          section_id: 7,
          form_question: "Question 3",
          question_options: [{ option_text: "C" }],
          question_keys: { formorder: 3 },
          form_sections: { title: "S2", description: "D2", header: "H2" },
        },
      ];

      const query = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: mockData, error: null }),
      };
      mockFrom.mockReturnValueOnce(query);

      const result = await formsQueries.getQuestionsOnline();

      expect(mockFrom).toHaveBeenCalledWith("questions");
      expect(query.eq).toHaveBeenCalledWith("is_active", true);
      expect(query.eq).toHaveBeenCalledWith("question_options.is_active", true);
      expect(query.order).toHaveBeenCalledWith("position", { referencedTable: "question_options", ascending: true });
      expect(result.map((question) => question.is_required)).toEqual([true, false, null]);
    });

    it("throws error if Supabase fails", async () => {
      const orderMock = jest.fn().mockResolvedValue({ data: null, error: { message: "Failed to fetch questions" } });
      const eqSecond = jest.fn().mockReturnValue({ order: orderMock });
      const eqFirst = jest.fn().mockReturnValue({ eq: eqSecond });
      const select = jest.fn().mockReturnValue({ eq: eqFirst });
    
      mockFrom.mockReturnValueOnce({ select });
    
      await expect(formsQueries.getQuestionsOnline()).rejects.toThrow("Failed to fetch questions");
    });
  });

});
