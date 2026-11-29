"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { getFormResponsesBySite, getSiteReportPage, getSiteReportStats, FormResponse } from "@/utils/supabase/reports";
import {
  getSiteByName,
  getSiteLinks,
  getSitePageFields,
  SiteLinks as SiteLinksData,
  SitePageFieldValue,
  SiteSummary,
} from "@/utils/supabase/sites";
import { getCurrentUserUid } from "@/utils/supabase/users";
import { daysSince } from "@/app/sites/page";
import { ArrowLeft, MapPin, Pencil, FileText, Map as MapIcon, AlertCircle } from "lucide-react";
import Image from 'next/image';
import ProtectedRoute from "@/components/ProtectedRoute";
import dynamic from 'next/dynamic';
import { siteDetailSteps } from '@/components/TutorialOverlay';
import { createClient } from '@/utils/supabase/client';
import UserNavBar from "@/components/HeaderDropdown";
import { REPORT_SEARCH_TOO_BROAD } from '@/lib/reportList';
import SiteLinks from "@/components/SiteLinks";
import SiteSteward from "./SiteSteward";
import SitePriority from "./SitePriority";
import SitePageEditor from "./SitePageEditor";
import SirPdfExportButton from "@/components/SirPdfExportButton";
import GpxTrackUpload, { canUploadGpxTracks } from "@/components/GpxTrackUpload";
import {
  fetchSiteGallery,
  formatAgeBadge,
  type GalleryItem,
  type InspectionViewMode,
} from "@/components/site-detail/siteDetailHelpers";
import {
  InspectionReportCard,
  NaturalnessScoreCard,
  ReportDetails,
  SiteStatsCards,
  SiteViewToggle,
} from "@/components/site-detail/SiteDetailCards";
import { QuestionComparisonView, SiteImageGallery } from "@/components/site-detail/ReportViews";

import { ReportListFilters, ReportPageNav, useReportList, useReportPage } from "@/components/site-detail/ReportListControls";
import { useApi } from "@/app/v2/_lib/useApi";
import { positiveReportNumber } from "@/lib/reportList";

const TutorialOverlay = dynamic(() => import('@/components/TutorialOverlay'), { ssr: false });

async function getCurrentUser(): Promise<{ email: string; role: string; name: string; avatar: string; approved: boolean } | null> {
  try {
    const supabase = createClient();
    
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError || !session?.user) {
      return null;
    }
    
    const email = session.user.email ?? '';
    const role = session.user.app_metadata?.role ?? 'steward';
    const name  = session.user.user_metadata?.full_name ?? '';
    const avatar = session.user.user_metadata?.avatar_url ?? '';
    
    return {
      email,
      role,
      name,
      avatar,
      approved: session.user.app_metadata?.authenticated === true,
    };
  } catch {
    return null;
  }
}

export default function SiteDetailScreen() {
  const params = useParams<{ namesite: string }>();
  const router = useRouter();
  const namesite = decodeURIComponent(params.namesite);
  // ?report=<id> (from the all-reports page) marks a report to expand and scroll to.
  const targetId = positiveReportNumber(useSearchParams().get('report'));

  const [site, setSite] = useState<SiteSummary | null>(null);
  const [siteLinks, setSiteLinks] = useState<SiteLinksData | null>(null);
  const [pageFields, setPageFields] = useState<SitePageFieldValue[]>([]);
  const [pageFieldsVersion, setPageFieldsVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedInspections, setExpandedInspections] = useState<Set<number>>(new Set());
  const scrollTargetRef = useRef<number | null>(null);
  const [viewMode, setViewMode] = useState<InspectionViewMode>('by-date');
  const [expandedQuestions, setExpandedQuestions] = useState<Set<string>>(new Set());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [, setUserLoading] = useState(true);

  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [gallerySearchQuery, setGallerySearchQuery] = useState("");
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<{ email: string; role: string; name:string; avatar:string; approved: boolean } | null>(null);
  const [forceTutorial, setForceTutorial] = useState(false);

  const handleStartTutorial = useCallback(() => {
    setForceTutorial(false);
    setTimeout(() => setForceTutorial(true), 50);
  }, []);

  const handleTutorialFinish = useCallback(() => {
    setForceTutorial(false);
  }, []);

      useEffect(() => {
        const fetchUser = async () => {
          setUserLoading(true);
          try {
            const user = await getCurrentUser();
            setCurrentUser(user);
          } catch {
            setCurrentUser(null);
          } finally {
            setUserLoading(false);
          }
        };
        fetchUser();
      }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const [siteData, uid] = await Promise.all([
          getSiteByName(namesite),
          getCurrentUserUid(),
        ]);
        // Archived and unknown site names come back empty here.
        if (siteData.length === 0) {
          setError('Site not found');
          setLoading(false);
          return;
        }
        if (siteData[0].is_active === false) {
          throw new Error('This site is not active');
        }
        setSite(siteData[0]);
        setCurrentUserId(uid ?? null);

        try {
          const { createClient } = await import('@/utils/supabase/client');
          const supabase = createClient();
          const { data: { session } } = await supabase.auth.getSession();
          setCurrentUserEmail(session?.user?.email ?? null);
        } catch { /* ignore */ }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error loading inspections';
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [namesite]);

  const controls = useReportList('site');
  const stats = useApi(site ? `site-reports:${site.namesite}:classic-stats` : null, () => getSiteReportStats(site!.id));
  const reports = useReportPage(
    site && viewMode === 'by-date' ? `site-reports:${site.namesite}:classic-page:` : null,
    controls.request,
    (request) => getSiteReportPage(site!.id, request),
  );
  const comparison = useApi(
    site && viewMode === 'by-question' ? `site-reports:${site.namesite}:classic-questions` : null,
    () => getFormResponsesBySite(site!.namesite),
  );

  useEffect(() => {
    if (targetId === null || scrollTargetRef.current === targetId || !reports.data) return;
    const target = document.getElementById(`report-${targetId}`);
    if (!target) return;
    scrollTargetRef.current = targetId;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [reports.data, targetId]);

  useEffect(() => {
    if (!site?.id) return;
    getSiteLinks(site.id)
      .then(setSiteLinks)
      .catch(() => setSiteLinks(null));
    getSitePageFields(site.id)
      .then(setPageFields)
      .catch(() => setPageFields([]));
  }, [site?.id, pageFieldsVersion]);

  useEffect(() => {
    if (!site?.id) return;

    let active = true;

    const loadGallery = async () => {
      setGalleryLoading(true);
      try {
        const items = await fetchSiteGallery(site.id);
        if (active) setGalleryItems(items);
      } catch (galleryError) {
        console.error("Gallery fetch error:", galleryError);
        if (active) setGalleryItems([]);
      } finally {
        if (active) setGalleryLoading(false);
      }
    };

    loadGallery();

    return () => {
      active = false;
    };
  }, [site?.id]);

  const average = stats.data?.average ?? null;

  const toggleInspection = (id: number) => {
    setExpandedInspections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const toggleQuestion = (questionId: string) => {
    setExpandedQuestions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(questionId)) {
        newSet.delete(questionId);
      } else {
        newSet.add(questionId);
      }
      return newSet;
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen classic-page-gradient flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 border-4 border-border-soft border-t-brand-primary rounded-full animate-spin"></div>
        <p className="text-text-muted font-medium">Loading site details...</p>
      </div>
    );
  }

  if (error || !site) {
    return (
      <div className="min-h-screen classic-page-gradient flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-error-surface rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-error" />
          </div>
          <h2 className="text-2xl font-bold text-brand-deep mb-2">Unable to Load Site</h2>
          <p className="text-text-muted mb-6">{error || "Site not found"}</p>
          <button
            onClick={() => router.push('/sites')}
            className="flex items-center gap-2 text-border-soft hover:text-white transition-colors mb-3 group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span className="text-base font-medium">Back to Sites</span>
          </button>
        </div>
      </div>
    );
  }

  const age = daysSince(site.inspectdate ?? '1900-01-01');
  const ageText = formatAgeBadge(age);
  const isAdmin = currentUser?.role === "admin";
  // Admins still see a hidden steward so they can manage the assignment.
  const stewardHidden = pageFields.some((field) => field.fieldKey === "designated_steward" && !field.isVisible);

  const renderReport = (response: FormResponse) => {
    const isExpanded = expandedInspections.has(response.id) !== (response.id === targetId);
    const isOwner = currentUserId !== null && response.user_id === currentUserId;

    return (
      <InspectionReportCard
        key={response.id}
        response={response}
        expanded={isExpanded}
        onToggle={() => toggleInspection(response.id)}
        missingDateLabel="N/A"
        date={response.inspection_date ?? response.created_at?.slice(0, 10)}
        domId={`report-${response.id}`}
        expandTestId="expand-inspection-button"
        actions={
          <>
            {isOwner && (
              <button
                onClick={() => router.push(`/detail/${params.namesite}/edit-report/${response.id}`)}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 mx-4 px-4 py-2 rounded-xl text-sm font-semibold bg-page-cream hover:bg-border-soft text-brand-deep transition-all"
                title="Edit report"
                data-testid="edit-form-button"
              >
                <Pencil className="w-4 h-4" />
                Edit report
              </button>
            )}
            {(isOwner || currentUser?.role === 'admin') && (
              <SirPdfExportButton responseId={response.id} />
            )}
          </>
        }
      >
        <ReportDetails response={response} showSubmittedBy hideEmptyAnswers />
      </InspectionReportCard>
    );
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen classic-page-gradient">

      {/* Tutorial Overlay for site detail page */}
      {!loading && (
        <TutorialOverlay
          key={forceTutorial ? 'force' : 'auto'}
          steps={siteDetailSteps}
          tutorialKey="detail"
          userId={currentUserEmail}
          forceRun={forceTutorial}
          onFinish={handleTutorialFinish}
        />
      )}

      <div id="tutorial-detail-header" className="classic-header-gradient text-white px-6 py-4 shadow-lg">
      <div className="max-w-7xl mx-auto">

    <button
      onClick={() => router.push('/sites')}
      className="flex items-center gap-1.5 text-on-brand hover:text-white transition-colors mb-4 group"
    >
      <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
      <span className="text-sm font-medium">Back to Sites</span>
    </button>

    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      {/* Left: icon + site info */}
      <div className="flex items-start sm:items-center gap-3 sm:gap-4">
        <Image
          src="/images/sapaa-icon-white.png"
          alt="SAPAA"
          width={140}
          height={140}
          priority
          className="h-12 sm:h-16 w-auto flex-shrink-0 opacity-100 mt-1"
        />
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1 sm:mt-2.5 leading-tight break-words">{site.namesite}</h1>
          {site.county && (
            <div className="flex items-start sm:items-center gap-2 text-border-soft">
              <MapPin className="w-5 h-5" />
              <span className="text-base">{site.county}</span>
            </div>
          )}
          {(isAdmin || !stewardHidden) && <SiteSteward siteId={site.id} isAdmin={isAdmin && currentUser?.approved === true} />}
          <SitePriority siteId={site.id} isAdmin={isAdmin && currentUser?.approved === true} />
          {siteLinks && (
            <div className="mt-1">
              <SiteLinks {...siteLinks} />
            </div>
          )}
          <button
            onClick={() => router.push(`/sites?site=${encodeURIComponent(site.namesite)}`)}
            className="mt-2 flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            data-testid="view-on-map"
          >
            <MapIcon className="w-4 h-4" />
            View on map
          </button>
          {isAdmin && (
            <SitePageEditor
              siteId={site.id}
              fields={pageFields}
              onSaved={() => setPageFieldsVersion((version) => version + 1)}
            />
          )}
        </div>
      </div>

      {/* Right: last visit badge + Help button */}
      <div className="flex items-center gap-3">
        <div className="bg-white/10 px-6 py-2 rounded-full border border-white/20 text-center flex-shrink-0">
          <div className="text-sm text-border-soft">Last Visit</div>
          <div className="text-lg font-bold">{ageText}</div>
        </div>
        <UserNavBar onStartTutorial={handleStartTutorial} />

      </div>
    </div>
  </div>
</div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">

        {stats.error ? (
          <p role="alert" className="text-brand-deep">Report totals did not load.{' '}
            <button type="button" onClick={stats.refetch} className="min-h-11 font-semibold underline">Try again</button>
          </p>
        ) : stats.data ? (
          <SiteStatsCards
            id="tutorial-detail-stats"
            className="grid md:grid-cols-3 gap-4"
            reportCount={stats.data.reportCount}
            average={average}
            condition={stats.data.text}
          />
        ) : (
          <p role="status" className="text-brand-deep">Loading report totals…</p>
        )}

        {average !== null && (
          <NaturalnessScoreCard
            average={average}
            description="Average across all inspections"
          />
        )}

        {/* New Report Button */}
        <div id="tutorial-new-report" className="mt-4">
          <button
            onClick={() => router.push(`/detail/${params.namesite}/new-report`)}
            className="w-full flex items-center justify-center border-2 border-success-ink gap-2 classic-action-gradient text-white font-bold py-4 px-6 rounded-2xl shadow-md hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] transition-all"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="16" />
              <line x1="8" y1="12" x2="16" y2="12" />
            </svg>
            <span className="text-base sm:text-lg text-center">New Site Inspection Report</span>
          </button>
        </div>

        {/* GPX Track Upload */}
        {canUploadGpxTracks(currentUser) && (
          <GpxTrackUpload siteId={site.id} />
        )}

        <SiteViewToggle
          id="tutorial-view-toggle"
          className="flex gap-1.5"
          viewMode={viewMode}
          onChange={setViewMode}
          dateTabClassName="flex-1 flex items-center justify-center gap-2 px-4 py-3 sm:py-4 rounded-2xl font-semibold text-sm sm:text-base transition-all border-2"
        />

        {/* ── VIEW BY DATE ── */}
        {viewMode === 'by-date' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-brand-deep flex items-center gap-2">
              <FileText className="w-6 h-6 text-brand-primary" />
              Inspection Reports
            </h2>

            <ReportListFilters list={controls} />
            <ReportPageNav data={reports.error ? undefined : reports.data} updating={reports.updating} onPage={(page) => controls.set('page', String(page))} />
            {reports.error ? (
              <p role="alert" className="text-brand-deep">
                {reports.error.message === REPORT_SEARCH_TOO_BROAD ? REPORT_SEARCH_TOO_BROAD : 'Reports did not load.'}{' '}
                <button type="button" onClick={reports.refetch} className="min-h-11 font-semibold underline">Try again</button>
              </p>
            ) : !reports.data ? (
              <p role="status" className="text-brand-deep">Loading inspection reports…</p>
            ) : (
              <>
                {reports.data.linkedReport && (
                  <section aria-label="Linked report">
                    <h3 className="mb-2 font-semibold text-brand-deep">Linked report</h3>
                    {renderReport(reports.data.linkedReport)}
                  </section>
                )}
                {reports.data.items.length ? reports.data.items.map(renderReport) : (
                  <p className="text-brand-deep">{controls.filtered ? 'No reports match your filters.' : 'No inspection reports recorded yet.'}</p>
                )}
              </>
            )}
          </div>
        )}
        {viewMode === 'by-question' && (
          comparison.error ? (
            <p role="alert" className="text-brand-deep">Report answers did not load.{' '}
              <button type="button" onClick={comparison.refetch} className="min-h-11 font-semibold underline">Try again</button>
            </p>
          ) : !comparison.data ? (
            <p role="status" className="text-brand-deep">Loading report answers…</p>
          ) : (
            <QuestionComparisonView
              inspections={comparison.data}
              expandedQuestions={expandedQuestions}
              onToggleQuestion={toggleQuestion}
            />
          )
        )}

        {viewMode === 'image-gallery' && (
          <SiteImageGallery
            items={galleryItems}
            siteName={site.namesite}
            loading={galleryLoading}
            searchQuery={gallerySearchQuery}
            onSearchQueryChange={setGallerySearchQuery}
          />
        )}

      </div>

    </div>
    </ProtectedRoute>
  );
}
