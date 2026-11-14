'use client';

import { Suspense } from 'react';
import { formatDate } from '@/lib/dates';
import Link from 'next/link';
import Image from 'next/image';
import { Archive, ClipboardList, Search } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import UserNavBar from '@/components/HeaderDropdown';
import { getAllSiteReportsPage, type SiteReportSummary } from '@/utils/supabase/queries';
import { REPORT_FILTER_LENGTH } from '@/lib/reportList';
import { ReportListFilters, ReportPageNav, useReportList, useReportPage } from '@/components/site-detail/ReportListControls';

function SiteName({ report }: { report: SiteReportSummary }) {
  // Archived sites are hidden from the app and a deactivated site's page shows an error,
  // so their reports are listed but not linked.
  if (report.siteId && !report.siteArchived && !report.siteInactive && report.siteName) {
    return (
      <Link
        href={`/detail/${encodeURIComponent(report.siteName)}?report=${report.id}`}
        className="hover:underline"
        data-testid={`report-site-link-${report.id}`}
      >
        {report.siteName}
      </Link>
    );
  }

  return (
    <span data-testid={`report-site-plain-${report.id}`}>
      {report.siteName ?? 'Unknown site'}
      {report.siteArchived && (
        <span
          data-testid={`report-site-archived-${report.id}`}
          className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800"
        >
          <Archive className="h-3 w-3" />
          Archived
        </span>
      )}
      {!report.siteArchived && report.siteInactive && (
        <span
          data-testid={`report-site-inactive-${report.id}`}
          className="ml-2 inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-600"
        >
          Inactive
        </span>
      )}
    </span>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<p role="status">Loading inspection reports…</p>}>
      <Reports />
    </Suspense>
  );
}

function Reports() {
  const list = useReportList('all');
  const reports = useReportPage('reports:classic:', list.request, getAllSiteReportsPage);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-br from-[#F7F2EA] via-[#E4EBE4] to-[#F7F2EA]">
        <div className="bg-gradient-to-r from-[#254431] to-[#356B43] text-white px-6 py-4 shadow-lg">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Image
                src="/images/sapaa-icon-white.png"
                alt="SAPAA"
                width={140}
                height={140}
                priority
                className="h-16 w-auto flex-shrink-0 opacity-100 mt-1"
              />
              <div>
                <h1 className="text-3xl font-bold mt-3">Inspection Reports</h1>
                <p className="text-[#E4EBE4] text-base mt-0.5">
                  Active inspection reports
                </p>
              </div>
            </div>

            <UserNavBar />
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 mt-2">
          <div className="mb-4 relative max-w-md">
            <Search aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#5B655D]" />
            <input
              type="search"
              value={list.text('q')}
              maxLength={REPORT_FILTER_LENGTH}
              onChange={(event) => list.set('q', event.target.value)}
              aria-label="Search reports"
              placeholder="Search by site, report number, or steward"
              data-testid="reports-search"
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-[#E4EBE4] rounded-xl text-[#1E2520] placeholder:text-[#5B655D] focus:outline-none focus:ring-2 focus:ring-[#356B43] focus:border-transparent shadow-sm"
            />
          </div>
          <ReportListFilters list={list} site />
          <ReportPageNav data={reports.error ? undefined : reports.data} updating={reports.updating} onPage={(page) => list.set('page', String(page))} />

          {reports.error ? (
            <div role="alert" className="mt-6 rounded-2xl bg-white p-6 text-[#254431]">
              <h2 className="font-bold">Unable to Load Reports</h2>
              <p className="mt-2">{reports.error.message}</p>
              <button type="button" onClick={reports.refetch} className="mt-2 min-h-11 font-semibold underline">Try Again</button>
            </div>
          ) : !reports.data ? (
            <p role="status" className="py-6 text-[#254431]">Loading inspection reports…</p>
          ) : reports.data.items.length === 0 ? (
            <div className="mt-6 bg-white rounded-2xl shadow-sm p-10 text-center">
              <ClipboardList className="w-10 h-10 text-[#5B655D] mx-auto mb-4" />
              <p className="text-[#5B655D]">
                {list.filtered ? 'No reports match your filters.' : 'No inspection reports recorded yet.'}
              </p>
            </div>
          ) : (
            <ul className="mt-6 bg-white rounded-2xl shadow-sm divide-y divide-[#E4EBE4]" data-testid="reports-list">
              {reports.data.items.map((report) => (
                <li key={report.id} data-testid={`report-row-${report.id}`} className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div>
                    <p className="font-semibold text-[#254431]">
                      <SiteName report={report} />
                    </p>
                    <p className="mt-1 text-sm text-[#5B655D]">
                      {report.inspectionNo ?? `Report #${report.id}`} · {formatDate(report.inspectionDate ?? report.createdAt?.slice(0, 10), 'medium', { missingLabel: 'Date not recorded' })}
                    </p>
                  </div>
                  <p className="text-sm text-[#5B655D]" data-testid={`report-submitter-${report.id}`}>
                    {report.submitterId && report.submitterName ? (
                      <Link href={`/people/${report.submitterId}`} className="font-semibold text-[#356B43] hover:underline">
                        {report.submitterName}
                      </Link>
                    ) : (
                      'Unknown steward'
                    )}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
