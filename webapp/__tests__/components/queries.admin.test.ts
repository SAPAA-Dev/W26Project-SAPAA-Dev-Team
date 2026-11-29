import * as reportsQueries from "../../utils/supabase/reports";
import * as statisticsQueries from "../../utils/supabase/statistics";
import * as sitesQueries from "../../utils/supabase/sites";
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

describe("Supabase admin-only actions", () => {
  const mockFrom = jest.fn();
  const mockRpc = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockCaller("admin");
    (createServerSupabase as jest.Mock).mockReturnValue({
      from: mockFrom,
      rpc: mockRpc,
    });
  });

  it.each([
    ["setFormResponseActive", () => reportsQueries.setFormResponseActive(1, false)],
    ["getFormResponsesBySiteAdmin", () => reportsQueries.getFormResponsesBySiteAdmin("Elk Island")],
    ["getNaturalnessDistribution", () => statisticsQueries.getNaturalnessDistribution()],
    ["getTopSitesDistribution", () => statisticsQueries.getTopSitesDistribution()],
    ["getSiteByNameAdmin", () => sitesQueries.getSiteByNameAdmin("Elk Island")],
  ])("%s rejects a steward and touches nothing", async (_name, call) => {
    mockCaller("steward");

    await expect(call()).rejects.toThrow("Only admins can edit sites.");
    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it.each([
    ["setFormResponseActive", () => reportsQueries.setFormResponseActive(1, false)],
    ["getFormResponsesBySiteAdmin", () => reportsQueries.getFormResponsesBySiteAdmin("Elk Island")],
    ["getNaturalnessDistribution", () => statisticsQueries.getNaturalnessDistribution()],
    ["getTopSitesDistribution", () => statisticsQueries.getTopSitesDistribution()],
    ["getSiteByNameAdmin", () => sitesQueries.getSiteByNameAdmin("Elk Island")],
  ])("%s rejects an admin whose approval was revoked", async (_name, call) => {
    mockCaller("admin", false);

    await expect(call()).rejects.toThrow("Only admins can edit sites.");
    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("lets an approved admin through", async () => {
    const mockIs = jest.fn().mockResolvedValue({ error: null });
    const mockEq = jest.fn().mockReturnValue({ is: mockIs });
    mockFrom.mockReturnValue({ update: jest.fn().mockReturnValue({ eq: mockEq }) });

    await expect(reportsQueries.setFormResponseActive(1, false)).resolves.toBeUndefined();
    expect(mockFrom).toHaveBeenCalledWith("form_responses");
    expect(mockIs).toHaveBeenCalledWith("archived_at", null);
  });

  it("returns an inactive site for an approved admin (2.0.3 AT4)", async () => {
    const query = Object.assign(Promise.resolve({
      data: [{
        id: 7,
        namesite: "Inactive Site",
        ab_county: null,
        is_active: false,
        ab_counties: null,
        latest_dated: [],
        latest_undated: [],
      }],
      error: null,
    }), {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      not: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
    });
    mockFrom.mockReturnValueOnce(query);

    await expect(sitesQueries.getSiteByNameAdmin("Inactive Site")).resolves.toEqual([{
      id: 7,
      namesite: "Inactive Site",
      county: null,
      ab_county: null,
      inspectdate: null,
      is_active: false,
      archived_at: null,
    }]);
    expect(query.eq).toHaveBeenCalledWith("namesite", "Inactive Site");
  });
});
