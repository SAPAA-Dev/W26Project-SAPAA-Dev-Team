import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import * as queries from "@/utils/supabase/statistics";
import { Pie } from 'react-chartjs-2';

jest.mock("@/utils/supabase/statistics", () => ({
  getSirSummary: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));

jest.mock("next/image", () => function MockImage({
  priority,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement> & { priority?: boolean }) {
  void priority;
  // eslint-disable-next-line @next/next/no-img-element -- test mock of next/image
  return <img {...props} alt={props.alt} />;
});

jest.mock("../../app/admin/AdminNavBar", () => function MockAdminNavBar() {
  return <div>AdminNavBarMock</div>;
});

jest.mock("@/components/ProtectedRoute", () => function MockProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div>{children}</div>;
});

jest.mock("react-chartjs-2", () => ({
  Pie: jest.fn(() => <div data-testid="pie-chart">PieChartMock</div>),
}));

jest.mock("chart.js", () => ({
  Chart: { register: jest.fn() },
  ArcElement: {},
  Tooltip: {},
  Legend: {},
}));

import Dashboard from "../../app/admin/dashboard/page";

const populatedSummary: Awaited<ReturnType<typeof queries.getSirSummary>> = {
  totalActiveSirs: 3,
  inactiveSiteSirs: 0,
  unlistedSiteSirs: 0,
  activeSiteCount: 2,
  lastInspectionDate: "2026-01-03",
  lastRecordDate: "2026-01-11T01:00:00Z",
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
};

const emptySummary: Awaited<ReturnType<typeof queries.getSirSummary>> = {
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
};

const filteredSummary: Awaited<ReturnType<typeof queries.getSirSummary>> = {
  totalActiveSirs: 1,
  inactiveSiteSirs: 0,
  unlistedSiteSirs: 0,
  activeSiteCount: 1,
  lastInspectionDate: "2026-01-03",
  lastRecordDate: "2026-01-10T18:00:00Z",
  bySite: [{ label: "Gamma Site", count: 1 }],
  bySteward: [{ label: "Carla Steward", count: 1 }],
  byVisitReason: [{ label: "Patrol", count: 1 }],
  naturalnessSpread: [{ label: "Great", count: 1 }],
};

describe("Admin Dashboard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(queries.getSirSummary).mockResolvedValue(populatedSummary);
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ count: 0 }),
    } as Response);
  });

  it("(#678) displays the full image count from the two count-only URLs", async () => {
    jest.mocked(global.fetch)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ count: 1120 }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ count: 1430 }) } as Response);
    render(<Dashboard />);

    const gallery = screen.getByRole("link", { name: /Image Gallery/ });
    expect(gallery).toHaveTextContent("—");
    expect(await within(gallery).findByText("2550 images")).toBeInTheDocument();
    expect(jest.mocked(global.fetch).mock.calls).toEqual([
      ["/api/gallery?count=1"], ["/api/homepage-images?count=1"],
    ]);
  });

  it("(7.0.3 AT1 success) shows every active SIR summary group", async () => {
    render(<Dashboard />);

    expect(await screen.findByText("Active SIRs by Site")).toBeInTheDocument();
    expect(screen.getByText("Active SIRs by Steward Name")).toBeInTheDocument();
    expect(screen.getByText("Active SIRs by Q42 Visit Reason")).toBeInTheDocument();
    expect(screen.getByText("Active SIR Q31 Naturalness Spread")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Active SIR Summary" })).getByText("Alpha Site")).toBeInTheDocument();
    expect(screen.getByText("Alice Steward")).toBeInTheDocument();
    expect(screen.getByText("Routine")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Active SIR Summary" })).getByText("Good")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Active SIR Naturalness Distribution" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Top 5 Sites by Active SIRs" })).toBeInTheDocument();
    expect(screen.getByText("Total Reports").parentElement).toHaveTextContent("Active, unarchived SIRs");
    expect(screen.getByText("Last Record")).toBeInTheDocument();
    expect(screen.getByTestId("overview-active-records")).toHaveTextContent("3");
    expect(screen.getByTestId("overview-last-record")).toHaveTextContent("Jan 10, 2026");
    expect(screen.getByRole("link", { name: /Image Gallery/ })).toHaveAttribute("href", "/admin/gallery");
  });

  it("(#524 AT1 success) shows what the total includes and links to reports on inactive sites", async () => {
    jest.mocked(queries.getSirSummary).mockResolvedValue({ ...populatedSummary, totalActiveSirs: 10, inactiveSiteSirs: 3, unlistedSiteSirs: 1 });
    render(<Dashboard />);

    const breakdown = await screen.findByTestId("overview-site-breakdown");
    expect(breakdown).toHaveTextContent("Includes 3 on inactive sites and 1 with no current site. Reports > All shows 6.");
    expect(within(breakdown).getByRole("link", { name: "Show reports on inactive sites" }))
      .toHaveAttribute("href", "/v2/reports?who=all&inactiveSites=1");
  });

  it("(#524 AT1 failure) leaves out the missing-site part and shows no breakdown before the summary loads", async () => {
    jest.mocked(queries.getSirSummary).mockRejectedValueOnce(new Error("Summary failed"));
    const { unmount } = render(<Dashboard />);
    expect(await screen.findByText("Summary failed")).toBeInTheDocument();
    expect(screen.queryByTestId("overview-site-breakdown")).not.toBeInTheDocument();
    unmount();

    jest.mocked(queries.getSirSummary).mockResolvedValue({ ...populatedSummary, inactiveSiteSirs: 2 });
    render(<Dashboard />);
    const breakdown = await screen.findByTestId("overview-site-breakdown");
    expect(breakdown).toHaveTextContent("Includes 2 on inactive sites. Reports > All shows 1.");
    expect(breakdown).not.toHaveTextContent("no current site");
  });

  it("(7.0.3 AT1 failure) shows an empty state when no active SIR matches", async () => {
    jest.mocked(queries.getSirSummary).mockResolvedValue(emptySummary);

    render(<Dashboard />);

    expect(await screen.findByText("No active SIRs match this date range.")).toBeInTheDocument();
    expect(screen.getByTestId("overview-active-records")).toHaveTextContent("0");
    expect(screen.getByTestId("overview-last-record")).toHaveTextContent("N/A");
    expect(screen.getAllByText("No active SIR data available.")).toHaveLength(2);
  });

  it("(7.0.3 AT1 failure) keeps overview sections without reporting zero when the initial request fails", async () => {
    jest.mocked(queries.getSirSummary).mockRejectedValue(new Error("Summary service unavailable."));
    render(<Dashboard />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Summary service unavailable.");
    expect(screen.getByTestId("overview-active-records")).toHaveTextContent("—");
    expect(screen.getByTestId("overview-last-record")).toHaveTextContent("—");
    expect(screen.getAllByText("Overview data is not available yet.")).toHaveLength(2);
    expect(screen.getByRole("link", { name: /Image Gallery/ })).toHaveAttribute("href", "/admin/gallery");
  });

  it("(7.0.3 AT2 success) recalculates every figure for an inclusive date range", async () => {
    jest.mocked(queries.getSirSummary)
      .mockResolvedValueOnce(populatedSummary)
      .mockResolvedValueOnce(filteredSummary);
    render(<Dashboard />);
    await screen.findByText("Active SIRs by Site");

    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-01-01" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-01-03" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply date range" }));

    await waitFor(() => {
      expect(queries.getSirSummary).toHaveBeenLastCalledWith("2026-01-01", "2026-01-03");
    });
    expect(await screen.findByText("1", { selector: "[data-testid='active-sir-total']" })).toBeInTheDocument();
    expect(screen.getByTestId("active-site-total")).toHaveTextContent("1");
    expect(screen.getByTestId("last-active-sir")).toHaveTextContent("Jan 3, 2026");
    expect(screen.getByTestId("last-active-sir").querySelector("time")).toHaveAttribute("datetime", "2026-01-03");
    expect(screen.getByText("Gamma Site")).toBeInTheDocument();
    expect(screen.getByText("Carla Steward")).toBeInTheDocument();
    expect(screen.getByText("Patrol")).toBeInTheDocument();
    expect(screen.getByText("Great")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Active SIR Summary" })).queryByText("Alpha Site")).not.toBeInTheDocument();
    expect(screen.getByTestId("overview-active-records")).toHaveTextContent("3");
    expect(screen.queryByText("Alice Steward")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Active SIR summary updated. 1 active SIR shown."
    );
  });

  it("(7.0.3 AT2 failure) refuses a reversed date range without replacing the figures", async () => {
    render(<Dashboard />);
    await screen.findByText("Active SIRs by Site");

    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-02-01" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-01-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply date range" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The start date must not be after the end date."
    );
    expect(queries.getSirSummary).toHaveBeenCalledTimes(1);
    expect(screen.getByText("3", { selector: "[data-testid='active-sir-total']" })).toBeInTheDocument();
  });

  it("(7.0.3 AT2 failure) hides stale figures when a filtered request fails", async () => {
    jest.mocked(queries.getSirSummary)
      .mockResolvedValueOnce(populatedSummary)
      .mockRejectedValueOnce(new Error("Summary service unavailable."));
    render(<Dashboard />);
    await screen.findByText("Active SIRs by Site");

    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-01-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply date range" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Summary service unavailable.");
    expect(screen.queryByTestId("active-sir-total")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Active SIR Summary" })).queryByText("Alpha Site")).not.toBeInTheDocument();
    expect(screen.getByTestId("overview-active-records")).toHaveTextContent("3");
    expect(screen.getByRole("status")).toHaveTextContent("The active SIR summary did not update.");
  });

  it("(7.0.3 AT1 success) ranks only the top five Sites in the retained overview", async () => {
    jest.mocked(queries.getSirSummary).mockResolvedValue({
      ...populatedSummary,
      bySite: Array.from({ length: 7 }, (_, index) => ({ label: `Site ${index + 1}`, count: 10 - index })),
    });
    render(<Dashboard />);
    await screen.findByText("Active SIRs by Site");
    const overview = within(screen.getByRole("region", { name: "Active SIR Overview" }));
    expect(overview.getByText("Site 1")).toBeInTheDocument();
    expect(overview.getByText("Site 5")).toBeInTheDocument();
    expect(overview.queryByText("Site 6")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Active SIR Summary" })).getByText("Site 7")).toBeInTheDocument();
  });

  it("(7.0.3 AT2 failure) keeps the overview when a date range has no reports and restores the summary on Clear dates", async () => {
    jest.mocked(queries.getSirSummary)
      .mockResolvedValueOnce(populatedSummary)
      .mockResolvedValueOnce(emptySummary)
      .mockResolvedValueOnce(populatedSummary);
    render(<Dashboard />);
    await screen.findByText("Active SIRs by Site");
    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2100-01-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply date range" }));
    await screen.findByText("No active SIRs match this date range.");
    expect(screen.getByTestId("active-sir-total")).toHaveTextContent("0");
    const overview = within(screen.getByRole("region", { name: "Active SIR Overview" }));
    expect(overview.getByTestId("overview-active-records")).toHaveTextContent("3");
    expect(overview.getByText("Alpha Site")).toBeInTheDocument();
    expect(overview.getByText("Good")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear dates" }));
    await screen.findByText("Active SIRs by Site");
    expect(screen.getByTestId("active-sir-total")).toHaveTextContent("3");
    expect(screen.getByLabelText("From date")).toHaveValue("");
    expect(queries.getSirSummary).toHaveBeenLastCalledWith(undefined, undefined);
  });

  it('(#380 AT3) uses current tokens for the incoming summary charts', async () => {
    document.documentElement.style.setProperty('--status-green', '#123456');
    try {
      render(<Dashboard />);
      await screen.findByText("Active SIRs by Site");
      const chart = jest.mocked(Pie).mock.calls.find(([props]) => props.data.labels?.includes('Good'))?.[0];
      expect(chart?.data.datasets[0].backgroundColor).toEqual(['#123456', '#E53935']);
      expect(chart?.data.datasets[0].borderColor).toBe('#FFFFFF');
      expect(chart?.options?.plugins?.tooltip?.backgroundColor).toBe('#254431');
    } finally {
      document.documentElement.style.removeProperty('--status-green');
    }
  });
});
