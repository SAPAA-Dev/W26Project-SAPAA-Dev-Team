"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArcElement, Chart as ChartJS, Legend, Tooltip } from "chart.js";
import { Pie } from "react-chartjs-2";
import Link from "next/link";
import { Calendar, FileText, ImageIcon, MapPin } from "lucide-react";
import { formatDate } from "@/lib/dates";
import {
  getSirSummary,
  type SirSummary,
  type SirSummaryCount,
} from "@/utils/supabase/queries";

ChartJS.register(ArcElement, Tooltip, Legend);

function SummaryTable({
  caption,
  rows,
}: {
  caption: string;
  rows: SirSummaryCount[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-2 border-[#E4EBE4] text-left text-[#5B655D]">
            <th scope="col" className="px-2 py-3 font-semibold">Category</th>
            <th scope="col" className="px-2 py-3 text-right font-semibold">Active SIR count</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b border-[#E4EBE4] last:border-0">
              <th scope="row" className="px-2 py-3 text-left font-medium text-[#254431]">
                {row.label}
              </th>
              <td className="px-2 py-3 text-right font-semibold text-[#254431]">{row.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function naturalnessColor(label: string) {
  const score = label.toLowerCase();
  if (score.includes("great") || score.includes("excellent")) return "#1C7C4D";
  if (score.includes("good")) return "#4CAF50";
  if (score.includes("passable") || score.includes("fair")) return "#FFA726";
  if (score.includes("cannot answer") || score.includes("n/a") || score.includes("no q31")) {
    return "#78909C";
  }
  if (score.includes("terrible") || score.includes("poor")) return "#E53935";
  return "#6B7280";
}

const chartOptions = {
  responsive: true,
  maintainAspectRatio: true,
  plugins: {
    legend: { display: false },
    tooltip: { backgroundColor: "#254431" },
  },
};

function DistributionChart({ rows, naturalness = false }: {
  rows: SirSummaryCount[];
  naturalness?: boolean;
}) {
  const siteColors = ["#FFB74D", "#4CAF50", "#2196F3", "#9C27B0", "#F44336"];
  return (
    <div className="mx-auto h-48 w-48" aria-hidden="true">
      <Pie
        data={{
          labels: rows.map((row) => row.label),
          datasets: [{
            data: rows.map((row) => row.count),
            backgroundColor: rows.map((row, index) => (
              naturalness ? naturalnessColor(row.label) : siteColors[index % siteColors.length]
            )),
            borderColor: "#FFFFFF",
            borderWidth: 2,
          }],
        }}
        options={chartOptions}
      />
    </div>
  );
}

function DashboardOverview({ summary, galleryImageCount }: {
  summary: SirSummary | null;
  galleryImageCount: number;
}) {
  const topSites = summary?.bySite.slice(0, 5) ?? [];
  const lastRecordDate = formatDate(summary?.lastRecordDate, 'medium', { missingLabel: 'N/A' });

  return (
    <section aria-labelledby="active-sir-overview-title" className="space-y-6">
      <div>
        <h2 id="active-sir-overview-title" className="text-xl font-bold text-[#254431]">Active SIR Overview</h2>
        <p className="mt-1 text-sm text-[#5B655D]">
          Report statistics include active, unarchived SIRs across all dates. The date filter below applies only to the summary.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border-2 border-[#E4EBE4] bg-white p-5 shadow-sm">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#356B43] to-[#254431]">
            <FileText aria-hidden="true" className="h-6 w-6 text-white" />
          </span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#5B655D]">Total Reports</p>
            <p data-testid="overview-active-records" className="text-3xl font-bold text-[#254431]">
              {summary?.totalActiveSirs ?? "—"}
            </p>
            <p className="mt-1 text-sm text-[#5B655D]">Active, unarchived SIRs</p>
          </div>
        </div>
        <Link href="/admin/gallery" className="flex items-center gap-4 rounded-2xl border-2 border-[#E4EBE4] bg-white p-5 shadow-sm hover:border-[#356B43] focus:outline-none focus:ring-2 focus:ring-[#356B43] focus:ring-offset-2">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#356B43] to-[#254431]">
            <ImageIcon aria-hidden="true" className="h-6 w-6 text-white" />
          </span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#5B655D]">Image Gallery</p>
            <p className="text-3xl font-bold text-[#254431]">{galleryImageCount} images</p>
          </div>
        </Link>
        <div className="flex items-center gap-4 rounded-2xl border-2 border-[#E4EBE4] bg-white p-5 shadow-sm">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#356B43] to-[#254431]">
            <Calendar aria-hidden="true" className="h-6 w-6 text-white" />
          </span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#5B655D]">Last Record</p>
            <p data-testid="overview-last-record" className="text-xl font-bold text-[#254431]">
              {summary ? lastRecordDate : "—"}
            </p>
            <p className="mt-1 text-sm text-[#5B655D]">Creation date of the latest active SIR</p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {[
          { title: "Active SIR Naturalness Distribution", rows: summary?.naturalnessSpread ?? [], naturalness: true },
          { title: "Top 5 Sites by Active SIRs", rows: topSites, naturalness: false },
        ].map(({ title, rows, naturalness }) => (
          <article key={title} className="rounded-2xl border-2 border-[#E4EBE4] bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-[#254431]">{title}</h3>
            {!summary ? (
              <p className="text-[#5B655D]">Overview data is not available yet.</p>
            ) : rows.length === 0 ? (
              <p className="text-[#5B655D]">No active SIR data available.</p>
            ) : (
              <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,12rem)_1fr]">
                <DistributionChart rows={rows} naturalness={naturalness} />
                <SummaryTable caption={title} rows={rows} />
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

export default function ActiveSirSummary({ galleryImageCount }: { galleryImageCount: number }) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [summary, setSummary] = useState<SirSummary | null>(null);
  const [overview, setOverview] = useState<SirSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async (nextFromDate = "", nextToDate = "") => {
    setLoading(true);
    setError(null);
    setSummary(null);
    try {
      const result = await getSirSummary(nextFromDate || undefined, nextToDate || undefined);
      setSummary(result);
      if (!nextFromDate && !nextToDate) setOverview(result);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Failed to load the active SIR summary.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the dashboard needs its initial server summary after the client mounts
    void loadSummary();
  }, [loadSummary]);

  const applyDateRange = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (fromDate && toDate && fromDate > toDate) {
      setError("The start date must not be after the end date.");
      return;
    }
    void loadSummary(fromDate, toDate);
  };

  const clearDateRange = () => {
    setFromDate("");
    setToDate("");
    void loadSummary();
  };

  return (
    <>
    <DashboardOverview summary={overview} galleryImageCount={galleryImageCount} />
    <section aria-labelledby="active-sir-summary-title" className="space-y-6">
      <div className="rounded-2xl border-2 border-[#E4EBE4] bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h2 id="active-sir-summary-title" className="text-xl font-bold text-[#254431] sm:text-2xl">
              Active SIR Summary
            </h2>
            <p className="mt-1 text-sm text-[#5B655D]">
              All figures include active, unarchived SIRs only. Both date boundaries are included.
            </p>
          </div>

          <form
            data-testid="sir-summary-filter"
            onSubmit={applyDateRange}
            className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 xl:w-auto xl:flex xl:items-end"
          >
            <div>
              <label htmlFor="sir-summary-from-date" className="mb-1 block text-sm font-semibold text-[#254431]">
                From date
              </label>
              <input
                id="sir-summary-from-date"
                type="date"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
                className="min-h-11 w-full rounded-xl border-2 border-[#356B43] bg-white px-3 py-2 text-[#1E2520] focus:outline-none focus:ring-2 focus:ring-[#356B43] focus:ring-offset-2"
              />
            </div>
            <div>
              <label htmlFor="sir-summary-to-date" className="mb-1 block text-sm font-semibold text-[#254431]">
                To date
              </label>
              <input
                id="sir-summary-to-date"
                type="date"
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
                className="min-h-11 w-full rounded-xl border-2 border-[#356B43] bg-white px-3 py-2 text-[#1E2520] focus:outline-none focus:ring-2 focus:ring-[#356B43] focus:ring-offset-2"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="min-h-11 rounded-xl bg-gradient-to-r from-[#356B43] to-[#254431] px-5 py-2 font-semibold text-white transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[#356B43] focus:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
            >
              Apply date range
            </button>
            <button
              type="button"
              disabled={loading || (!fromDate && !toDate)}
              onClick={clearDateRange}
              className="min-h-11 rounded-xl border-2 border-[#356B43] px-5 py-2 font-semibold text-[#356B43] hover:bg-[#E4EBE4] focus:outline-none focus:ring-2 focus:ring-[#356B43] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Clear dates
            </button>
          </form>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-[#B91C1C] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#7F1D1D]">
            {error}
          </p>
        )}
        <p role="status" aria-live="polite" className="sr-only">
          {loading
            ? "Loading active SIR summary."
            : error
              ? "The active SIR summary did not update."
              : summary
                ? `Active SIR summary updated. ${summary.totalActiveSirs} active ${summary.totalActiveSirs === 1 ? "SIR" : "SIRs"} shown.`
                : ""}
        </p>
      </div>

      {loading && !summary && (
        <div className="rounded-2xl border-2 border-[#E4EBE4] bg-white p-6 text-[#5B655D]">
          Loading active SIR summary...
        </div>
      )}

      {summary && (
        <>
          <div aria-busy={loading} className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border-2 border-[#E4EBE4] bg-white p-5 shadow-sm">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#356B43] to-[#254431]">
                  <FileText aria-hidden="true" className="h-6 w-6 text-white" />
                </span>
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-[#5B655D]">Active SIRs</p>
                  <p data-testid="active-sir-total" className="text-3xl font-bold text-[#254431]">
                    {summary.totalActiveSirs}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[#E4EBE4] bg-white p-5 shadow-sm">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#356B43] to-[#254431]">
                  <MapPin aria-hidden="true" className="h-6 w-6 text-white" />
                </span>
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-[#5B655D]">Sites with Active SIRs</p>
                  <p data-testid="active-site-total" className="text-3xl font-bold text-[#254431]">
                    {summary.activeSiteCount}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[#E4EBE4] bg-white p-5 shadow-sm">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#356B43] to-[#254431]">
                  <Calendar aria-hidden="true" className="h-6 w-6 text-white" />
                </span>
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-[#5B655D]">Last Active SIR</p>
                  <p data-testid="last-active-sir" className="text-xl font-bold text-[#254431]">
                    {summary.lastInspectionDate ? (
                      <time dateTime={summary.lastInspectionDate}>
                        {formatDate(summary.lastInspectionDate)}
                      </time>
                    ) : "N/A"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {summary.totalActiveSirs === 0 ? (
            <div className="rounded-2xl border-2 border-[#E4EBE4] bg-white p-8 text-center text-[#5B655D]">
              No active SIRs match this date range.
            </div>
          ) : (
            <div aria-busy={loading} className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <article className="rounded-2xl border-2 border-[#E4EBE4] bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-lg font-bold text-[#254431]">Active SIRs by Site</h3>
                <SummaryTable caption="Active SIR counts by Site" rows={summary.bySite} />
              </article>

              <article className="rounded-2xl border-2 border-[#E4EBE4] bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-lg font-bold text-[#254431]">Active SIRs by Steward Name</h3>
                <SummaryTable caption="Active SIR counts by steward name" rows={summary.bySteward} />
              </article>

              <article className="rounded-2xl border-2 border-[#E4EBE4] bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-lg font-bold text-[#254431]">Active SIRs by Q42 Visit Reason</h3>
                <SummaryTable caption="Active SIR counts by Q42 visit reason" rows={summary.byVisitReason} />
              </article>

              <article className="rounded-2xl border-2 border-[#E4EBE4] bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-lg font-bold text-[#254431]">Active SIR Q31 Naturalness Spread</h3>
                <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,12rem)_1fr]">
                  <DistributionChart rows={summary.naturalnessSpread} naturalness />
                  <SummaryTable
                    caption="Active SIR Q31 naturalness score counts"
                    rows={summary.naturalnessSpread}
                  />
                </div>
              </article>
            </div>
          )}
        </>
      )}
    </section>
    </>
  );
}
