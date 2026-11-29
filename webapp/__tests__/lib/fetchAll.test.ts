import { fetchAll } from "@/lib/api/v1/server/db";

jest.mock("@/utils/supabase/server", () => ({ createServerSupabase: jest.fn() }));

const fullPage = Array.from({ length: 1000 }, (_, id) => ({ id }));

describe("fetchAll (#678)", () => {
  it.each([
    { label: "empty", rows: [] },
    { label: "short", rows: [{ id: 1000 }] },
  ])("stops after the final $label page", async ({ rows }) => {
    const page = jest.fn()
      .mockResolvedValueOnce({ data: fullPage, error: null })
      .mockResolvedValueOnce({ data: rows, error: null });

    await expect(fetchAll(page)).resolves.toEqual([...fullPage, ...rows]);
    expect(page.mock.calls).toEqual([[0, 999], [1000, 1999]]);
  });

  it("rejects a later read failure instead of returning only the first page", async () => {
    const page = jest.fn()
      .mockResolvedValueOnce({ data: fullPage, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: "Page unavailable" } });

    await expect(fetchAll(page)).rejects.toThrow("Page unavailable");
    expect(page).toHaveBeenCalledTimes(2);
  });
});
