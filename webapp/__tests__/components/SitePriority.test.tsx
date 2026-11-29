import React from "react";
import { act, render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import SitePriority from "@/app/detail/[namesite]/SitePriority";
import { getSitePriority, saveSitePriorityScores } from "@/utils/site-priority-actions";

// Each score is a row of 0-5 radio buttons.
const pick = (key: string, value: string) =>
  fireEvent.click(within(screen.getByTestId(`site-priority-input-${key}`)).getByLabelText(value));
const picked = (key: string, value: string) =>
  within(screen.getByTestId(`site-priority-input-${key}`)).getByLabelText(value);

jest.mock("@/utils/site-priority-actions", () => ({
  getSitePriority: jest.fn(),
  saveSitePriorityScores: jest.fn(),
}));

const SCORED = {
  scores: { abuses: 2, biological: 3, time: 4 },
  priority: 9,
  savedAt: "2026-10-01T00:00:00Z",
  needsReassessment: false,
  savedBy: null,
};

describe("SitePriority", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows a steward the priority and the three scores, with no edit control (2.0.12 AT4)", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue(SCORED);
    render(<SitePriority siteId={7} isAdmin={false} />);

    expect(await screen.findByTestId("site-priority-value")).toHaveTextContent("9");
    const scores = screen.getByTestId("site-priority-scores");
    expect(scores).toHaveTextContent("Abuses: 2");
    expect(scores).toHaveTextContent("Biological imperatives: 3");
    expect(scores).toHaveTextContent("Time since the last visit: 4");
    expect(screen.queryByTestId("site-priority-edit")).not.toBeInTheDocument();
  });

  it("says that a site has no scores yet", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue({ scores: null, priority: null, savedAt: null, needsReassessment: false });
    render(<SitePriority siteId={7} isAdmin={false} />);
    expect(await screen.findByText("To-visit priority not scored yet")).toBeInTheDocument();
  });

  it("shows an error, not 'not scored yet', when the lookup fails", async () => {
    (getSitePriority as jest.Mock).mockRejectedValue(new Error("network"));
    render(<SitePriority siteId={7} isAdmin />);

    expect(await screen.findByText("The to-visit priority could not be loaded.")).toBeInTheDocument();
    expect(screen.queryByText("To-visit priority not scored yet")).not.toBeInTheDocument();
    expect(screen.queryByTestId("site-priority-edit")).not.toBeInTheDocument();
  });

  it("lets an admin enter the three scores and shows the new priority (2.0.12 AT1, AT2)", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue({ scores: null, priority: null, savedAt: null, needsReassessment: false });
    (saveSitePriorityScores as jest.Mock).mockResolvedValue({ success: true, priority: SCORED });
    render(<SitePriority siteId={7} isAdmin />);

    fireEvent.click(await screen.findByTestId("site-priority-edit"));
    pick("abuses", "2");
    pick("biological", "3");
    pick("time", "4");
    fireEvent.click(screen.getByTestId("site-priority-save"));

    await waitFor(() => expect(screen.getByTestId("site-priority-value")).toHaveTextContent("9"));
    expect(saveSitePriorityScores).toHaveBeenCalledWith(7, { abuses: 2, biological: 3, time: 4 });
    expect(screen.queryByTestId("site-priority-save")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Saved.");
  });

  it("starts the form from the saved scores", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue(SCORED);
    render(<SitePriority siteId={7} isAdmin />);

    fireEvent.click(await screen.findByText("Edit scores"));
    expect(picked("abuses", "2")).toBeChecked();
    expect(picked("time", "4")).toBeChecked();
  });

  it("keeps a failed save visible after Cancel (2.0.12 AT5, #628)", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue(SCORED);
    (saveSitePriorityScores as jest.Mock).mockResolvedValue({ success: false, error: "Only an Admin can change the scores." });
    render(<SitePriority siteId={7} isAdmin />);

    fireEvent.click(await screen.findByText("Edit scores"));
    fireEvent.click(screen.getByTestId("site-priority-save"));

    expect(await screen.findByRole("alert")).toHaveTextContent("Only an Admin can change the scores.");
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByRole("form", { name: "To-visit priority scores" })).not.toBeInTheDocument();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Only an Admin can change the scores.");
    expect(alert).toBeVisible();
    expect(screen.getByTestId("site-priority-value")).toHaveTextContent("9");

    fireEvent.click(screen.getByText("Edit scores"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("sends an empty field as null so the server refuses the save", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue({ scores: null, priority: null, savedAt: null, needsReassessment: false });
    (saveSitePriorityScores as jest.Mock).mockResolvedValue({ success: false, error: "Each score must be a whole number from 0 to 5." });
    render(<SitePriority siteId={7} isAdmin />);

    fireEvent.click(await screen.findByTestId("site-priority-edit"));
    pick("abuses", "2");
    fireEvent.click(screen.getByTestId("site-priority-save"));

    expect(await screen.findByRole("alert")).toHaveTextContent("Each score must be a whole number from 0 to 5.");
    expect(saveSitePriorityScores).toHaveBeenCalledWith(7, { abuses: 2, biological: null, time: null });
  });

  it("shows the running total only once all three scores are picked (#549)", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue({ scores: null, priority: null, savedAt: null, needsReassessment: false });
    render(<SitePriority siteId={7} isAdmin />);

    fireEvent.click(await screen.findByTestId("site-priority-edit"));
    pick("abuses", "2");
    pick("biological", "3");
    expect(screen.getByText(/^Total/)).toHaveTextContent("Total – of 15");
    pick("time", "5");
    expect(screen.getByText(/^Total/)).toHaveTextContent("Total 10 of 15");
  });

  it("sends one save when Save is pressed twice before React re-renders (#549, QA S5-PRI-14)", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue(SCORED);
    (saveSitePriorityScores as jest.Mock).mockReturnValue(new Promise(() => {}));
    render(<SitePriority siteId={7} isAdmin />);

    fireEvent.click(await screen.findByTestId("site-priority-edit"));
    const save = screen.getByTestId("site-priority-save");
    act(() => {
      fireEvent.click(save);
      fireEvent.click(save);
    });
    expect(saveSitePriorityScores).toHaveBeenCalledTimes(1);
  });

  it("offers no edit button until the saved scores load (#628)", async () => {
    let resolve: (value: typeof SCORED) => void = () => {};
    (getSitePriority as jest.Mock).mockReturnValue(new Promise((r) => { resolve = r; }));
    render(<SitePriority siteId={7} isAdmin />);

    expect(screen.queryByTestId("site-priority-edit")).not.toBeInTheDocument();
    await act(async () => resolve(SCORED));
    expect(await screen.findByTestId("site-priority-edit")).toHaveTextContent("Edit scores");
  });

  it("disables Cancel while a save is running (#628)", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue(SCORED);
    let finish: (value: unknown) => void = () => {};
    (saveSitePriorityScores as jest.Mock).mockReturnValue(new Promise((r) => { finish = r; }));
    render(<SitePriority siteId={7} isAdmin />);

    fireEvent.click(await screen.findByTestId("site-priority-edit"));
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
    fireEvent.click(screen.getByTestId("site-priority-save"));
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    await act(async () => finish({ success: false, error: "Only an Admin can change the scores." }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Only an Admin can change the scores.");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
  });

  it("moves focus into the form on open and back to the edit button on Cancel (#549)", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue(SCORED);
    render(<SitePriority siteId={7} isAdmin />);

    fireEvent.click(await screen.findByTestId("site-priority-edit"));
    expect(screen.getByText(/^Score each from/)).toHaveFocus();
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.getByTestId("site-priority-edit")).toHaveFocus();
  });

  it("returns focus to the edit button after a save (#549)", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue(SCORED);
    (saveSitePriorityScores as jest.Mock).mockResolvedValue({ success: true, priority: SCORED });
    render(<SitePriority siteId={7} isAdmin />);

    fireEvent.click(await screen.findByTestId("site-priority-edit"));
    fireEvent.click(screen.getByTestId("site-priority-save"));
    await waitFor(() => expect(screen.getByTestId("site-priority-edit")).toHaveFocus());
  });

  it("does not take focus when the page loads (#549)", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue(SCORED);
    render(<SitePriority siteId={7} isAdmin />);

    expect(await screen.findByTestId("site-priority-edit")).not.toHaveFocus();
  });

  it("shows an admin who scored the site, as the person with the member number (1.0.7 MA-connect)", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue({ ...SCORED, savedBy: "Frank Potter · SAPAA-000123" });
    render(<SitePriority siteId={7} isAdmin />);

    expect(await screen.findByTestId("site-priority-saved-by")).toHaveTextContent("Scored by Frank Potter · SAPAA-000123");
  });

  it("shows no 'Scored by' line when the server sends no name (1.0.7 MA-connect)", async () => {
    (getSitePriority as jest.Mock).mockResolvedValue(SCORED);
    render(<SitePriority siteId={7} isAdmin />);

    await screen.findByTestId("site-priority-value");
    expect(screen.queryByTestId("site-priority-saved-by")).not.toBeInTheDocument();
  });

  describe("one-year reminder (2.0.13)", () => {
    it("shows the reminder when the server flags old points (AT1)", async () => {
      (getSitePriority as jest.Mock).mockResolvedValue({ ...SCORED, savedAt: "2025-01-01T00:00:00Z", needsReassessment: true });
      render(<SitePriority siteId={7} isAdmin />);
      expect(await screen.findByTestId("site-priority-reminder")).toHaveTextContent("Reassess them");
    });

    it("hides the reminder when the server does not flag the points (AT2, AT4)", async () => {
      (getSitePriority as jest.Mock).mockResolvedValue(SCORED);
      render(<SitePriority siteId={7} isAdmin />);
      await screen.findByTestId("site-priority-value");
      expect(screen.queryByTestId("site-priority-reminder")).not.toBeInTheDocument();
    });

    it("removes the reminder after the admin saves new points (AT3)", async () => {
      (getSitePriority as jest.Mock).mockResolvedValue({ ...SCORED, savedAt: "2025-01-01T00:00:00Z", needsReassessment: true });
      (saveSitePriorityScores as jest.Mock).mockResolvedValue({ success: true, priority: SCORED });
      render(<SitePriority siteId={7} isAdmin />);

      fireEvent.click(await screen.findByText("Edit scores"));
      fireEvent.click(screen.getByTestId("site-priority-save"));

      await waitFor(() => expect(screen.queryByTestId("site-priority-reminder")).not.toBeInTheDocument());
    });
  });
});
