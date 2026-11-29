"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { refreshReportViews } from '@/app/v2/_lib/useApi';
import { neutralizeCsvFormula } from '@/lib/csv';
import { takeBackDestination } from '@/lib/navigationStack';
import {
  getFormResponsesBySiteAdmin,
  FormResponse,
  setFormResponseActive,
  updateSiteInspectionAnswers,
  archiveSiteInspectionReport,
  getSiteInspectionReportDeleteImpact,
  SiteInspectionReportDeleteImpact,
} from "@/utils/supabase/reports";
import { getSiteByNameAdmin, SiteSummary } from "@/utils/supabase/sites";
import { daysSince } from "@/app/sites/page";
import AdminNavBar from "@/app/admin/AdminNavBar";
import PdfExportModal from '@/components/PdfExportModal';
import DeleteImageButton from '@/components/DeleteImageButton';
import ArchiveReportModal from '@/app/admin/reports/components/ArchiveReportModal';
import Image from 'next/image';
import {
  ArrowLeft,
  MapPin,
  FileText,
  AlertCircle,
  Settings,
  X,
  Eye,
  EyeOff,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Search,
  Download,
  Edit3,
  Save,
  Loader2,
  Power,
  Archive,
} from "lucide-react";
import {
  computeAverageNaturalness,
  fetchSiteGallery,
  formatAgeBadge,
  formatInspectionExportDate,
  getInspectionDate,
  type GalleryItem,
  type InspectionViewMode,
} from "@/components/site-detail/siteDetailHelpers";
import { edmontonToday, formatDate } from "@/lib/dates";
import {
  InspectionReportCard,
  NaturalnessScoreCard,
  ReportDetails,
  SiteStatsCards,
  SiteViewToggle,
} from "@/components/site-detail/SiteDetailCards";
import { QuestionComparisonView, SiteImageGallery } from "@/components/site-detail/ReportViews";

type AdminFormResponse = FormResponse & { is_active: boolean };

interface EditableAnswer {
  question_id: number;
  question_text: string;
  obs_value: string;
  obs_comm: string;
  section_id: number | null;
  section_title: string | null;
  is_hidden: boolean;
}

export default function AdminSiteDetails() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const namesite = decodeURIComponent(params.id);

  const [inspections, setInspections] = useState<AdminFormResponse[]>([]);
  const [site, setSite] = useState<SiteSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedInspections, setExpandedInspections] = useState<Set<number>>(new Set());
  const [viewMode, setViewMode] = useState<InspectionViewMode>('by-date');
  const [expandedQuestions, setExpandedQuestions] = useState<Set<string>>(new Set());
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [showDataQuality, setShowDataQuality] = useState(false);


  // Edit modal state
  const [editingResponse, setEditingResponse] = useState<AdminFormResponse | null>(null);
  const [editAnswers, setEditAnswers] = useState<EditableAnswer[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Toggle active state
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // The archive dialog loads current counts before it lets the admin continue.
  const [archiveTarget, setArchiveTarget] = useState<AdminFormResponse | null>(null);
  const [archiveImpact, setArchiveImpact] = useState<SiteInspectionReportDeleteImpact | null>(null);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [archiveReason, setArchiveReason] = useState('');
  const [loadingArchiveImpact, setLoadingArchiveImpact] = useState(false);
  const [archivingReport, setArchivingReport] = useState(false);

  // Gallery state
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [gallerySearchQuery, setGallerySearchQuery] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const siteData = await getSiteByNameAdmin(namesite);
        const selectedSite = siteData[0];

        if (!selectedSite) {
          throw new Error('Site not found');
        }

        const details = await getFormResponsesBySiteAdmin(selectedSite.namesite);

        setSite(selectedSite);
        setInspections(details);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error loading inspections';
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [namesite]);

  // Fetch gallery images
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

  // Close export menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showExportMenu && !target.closest('.export-menu-container')) {
        setShowExportMenu(false);
      }
    };
    if (showExportMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showExportMenu]);


  // Only count active inspections for stats
  const activeInspections = useMemo(() => inspections.filter(i => i.is_active), [inspections]);

  const { average, text: avgText } = computeAverageNaturalness(activeInspections);

  const toggleInspection = (id: number) => {
    setExpandedInspections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
      return newSet;
    });
  };

  const toggleQuestion = (questionId: string) => {
    setExpandedQuestions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(questionId)) newSet.delete(questionId); else newSet.add(questionId);
      return newSet;
    });
  };

  // Toggle active/inactive
  const handleToggleActive = async (response: AdminFormResponse) => {
    setTogglingId(response.id);
    try {
      const newActive = !response.is_active;
      await setFormResponseActive(response.id, newActive);
      setInspections(prev =>
        prev.map(ins => ins.id === response.id ? { ...ins, is_active: newActive } : ins)
      );
    } catch (err: unknown) {
      console.error('Error toggling form response:', err);
      alert(`Failed to update status: ${(err as Error).message}`);
    } finally {
      setTogglingId(null);
    }
  };

  const handleOpenArchive = async (response: AdminFormResponse) => {
    setArchiveReason('');
    setArchiveTarget(response);
    setArchiveImpact(null);
    setArchiveError(null);
    setLoadingArchiveImpact(true);
    try {
      setArchiveImpact(await getSiteInspectionReportDeleteImpact(response.id));
    } catch (impactError) {
      setArchiveError(
        impactError instanceof Error ? impactError.message : 'Failed to load report details'
      );
    } finally {
      setLoadingArchiveImpact(false);
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget || archivingReport) return;
    setArchivingReport(true);
    setArchiveError(null);
    try {
      await archiveSiteInspectionReport(archiveTarget.id, archiveReason);
      // Hide the archived report and its images without making the admin reload the page.
      setInspections((current) => current.filter((report) => report.id !== archiveTarget.id));
      setGalleryItems((current) =>
        current.filter((item) => Number(item.response_id) !== archiveTarget.id)
      );
      setArchiveTarget(null);
      setArchiveImpact(null);
    } catch (archiveFailure) {
      setArchiveError(
        archiveFailure instanceof Error ? archiveFailure.message : 'Failed to archive report'
      );
    } finally {
      setArchivingReport(false);
    }
  };

  const handleCloseArchive = () => {
    if (archivingReport) return;
    setArchiveTarget(null);
    setArchiveImpact(null);
    setArchiveError(null);
  };

  // Open edit modal
  const handleOpenEditModal = (response: AdminFormResponse) => {
    setEditingResponse(response);
    setEditAnswers(response.answers.map(a => ({
      question_id: a.question_id,
      question_text: a.question_text,
      obs_value: a.obs_value ?? '',
      obs_comm: a.obs_comm ?? '',
      section_id: a.section_id,
      section_title: a.section_title,
      is_hidden: a.is_hidden === true,
    })));
  };

  const handleEditAnswerChange = useCallback((questionId: number, field: 'obs_value' | 'obs_comm', value: string) => {
    setEditAnswers(prev => prev.map(a =>
      a.question_id === questionId ? { ...a, [field]: value } : a
    ));
  }, []);

  const handleSaveEdit = async () => {
    if (!editingResponse) return;
    setIsSaving(true);
    try {
      const batchArray = editAnswers
        .filter(a => a.is_hidden || a.obs_value || a.obs_comm)
        .map(a => ({
          question_id: a.question_id,
          obs_value: a.obs_value.trim() !== '' ? a.obs_value.trim() : null,
          obs_comm: a.obs_comm.trim() !== '' ? a.obs_comm.trim() : null,
          is_hidden: a.is_hidden,
        }));
  
      const inspectionDate = editingResponse.inspection_date ?? editingResponse.created_at ?? edmontonToday();
      await updateSiteInspectionAnswers(editingResponse.id, batchArray, inspectionDate);
      refreshReportViews(editingResponse.id, namesite);
  
      if (site) {
        const details = await getFormResponsesBySiteAdmin(site.namesite);
        setInspections(details);
      }
  
      setEditingResponse(null);
      setEditAnswers([]);
    } catch (err: unknown) {
      console.error('Error saving:', err);
      alert(`Failed to save changes: ${(err as Error).message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = (format: 'csv' | 'json') => {
    if (format === 'csv') {
      const headers = ['Date', 'Score', 'Steward', 'Naturalness Details', 'Active'];
      const rows = inspections.map(insp => [
        formatInspectionExportDate(getInspectionDate(insp)),
        insp.naturalness_score || '',
        insp.steward || '',
        insp.naturalness_details || '',
        insp.is_active ? 'Yes' : 'No',
      ]);
      // #633: share formula neutralization with v2 and API exports, then double inner quotes.
      const csvCell = (cell: unknown) => `"${neutralizeCsvFormula(String(cell ?? '')).replace(/"/g, '""')}"`;
      const csv = [headers, ...rows].map(row => row.map(csvCell).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${namesite}-inspections.csv`;
      a.click();
    } else {
      const json = JSON.stringify({ site, inspections }, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${namesite}-inspections.json`;
      a.click();
    }
    setShowExportMenu(false);
  };

  const getDataQualityScore = (response: AdminFormResponse): { score: number; issues: string[] } => {
    const issues: string[] = [];
    let score = 100;
    if (!getInspectionDate(response)) { issues.push('Missing date'); score -= 20; }
    if (!response.naturalness_score || response.naturalness_score.trim() === '') { issues.push('Missing naturalness score'); score -= 25; }
    if (response.answers.length === 0) { issues.push('No answers recorded'); score -= 15; }
    if (!response.naturalness_details || response.naturalness_details.trim() === '') { issues.push('Missing naturalness details'); score -= 10; }
    return { score: Math.max(0, score), issues };
  };

  const filteredInspections = useMemo(() => {
    if (!filterText.trim()) return inspections;
    const lower = filterText.toLowerCase();
    return inspections.filter(insp => {
      return (
        (insp.inspection_date?.toLowerCase().includes(lower)) ||
        (insp.created_at?.toLowerCase().includes(lower)) ||
        (insp.naturalness_score?.toLowerCase().includes(lower)) ||
        (insp.naturalness_details?.toLowerCase().includes(lower)) ||
        (insp.steward?.toLowerCase().includes(lower)) ||
        insp.answers.some(a =>
          (a.obs_value?.toLowerCase().includes(lower)) ||
          (a.obs_comm?.toLowerCase().includes(lower)) ||
          (a.question_text?.toLowerCase().includes(lower))
        )
      );
    });
  }, [inspections, filterText]);

  const handleBack = () => router.push(takeBackDestination('/admin/sites'));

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
          <button onClick={handleBack} className="flex items-center gap-2 text-border-soft hover:text-white transition-colors mb-3 group">
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span className="text-base font-medium">Back to Admin Sites</span>
          </button>
        </div>
      </div>
    );
  }

  const age = daysSince(site.inspectdate ?? '1900-01-01');
  const ageText = formatAgeBadge(age);

  const editSections = editAnswers.length > 0 ? (() => {
    const sections: Array<{ sectionTitle: string | null; answers: EditableAnswer[] }> = [];
    const seen = new Map<string, number>();
    for (const a of editAnswers) {
      const key = a.section_title ?? 'Other';
      if (!seen.has(key)) {
        seen.set(key, sections.length);
        sections.push({ sectionTitle: a.section_title, answers: [] });
      }
      sections[seen.get(key)!].answers.push(a);
    }
    return sections;
  })() : [];

  return (
    <div className="min-h-screen classic-page-gradient">
      {/* Header - matches site details layout */}
      <div className="classic-header-gradient text-white px-4 sm:px-6 py-4 shadow-lg">
        <div className="max-w-7xl mx-auto">
          <button
            onClick={handleBack}
            className="flex items-center gap-1.5 text-on-brand hover:text-white transition-colors mb-4 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-medium">Back to Admin Sites</span>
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
                <div className="flex items-center gap-3 mt-2.5">
                  <h1 className="text-2xl sm:text-3xl font-bold leading-tight break-words">{site.namesite}</h1>
                  <span className="px-3 py-1 bg-white/20 rounded-full text-xs font-semibold flex items-center gap-1">
                    <Settings className="w-3 h-3" />
                    Admin View
                  </span>
                </div>
                {site.county && (
                  <div className="flex items-start sm:items-center gap-2 text-border-soft">
                    <MapPin className="w-5 h-5 flex-shrink-0" />
                    <span className="text-base">{site.county}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: export + last visit badge */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto flex-shrink-0">
              <div className="relative export-menu-container">
                <button
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  className="w-full sm:w-auto justify-center bg-white/10 px-4 py-2 rounded-2xl sm:rounded-full border border-white/20 hover:bg-white/20 transition-colors flex items-center gap-2 text-sm font-medium"
               >
                  <Download className="w-4 h-4" />
                  Export
                </button>
                {showExportMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border-2 border-border-soft overflow-hidden z-10">
                    <button onClick={() => handleExport('csv')} className="w-full text-left px-4 py-3 hover:bg-page-cream text-text-primary transition-colors border-b border-border-soft flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4" />
                      Export as CSV
                    </button>
                    <button onClick={() => handleExport('json')} className="w-full text-left px-4 py-3 hover:bg-page-cream text-text-primary transition-colors flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Export as JSON
                    </button>
                    <button
                      onClick={() => {
                        setShowExportMenu(false);
                        setShowPdfModal(true);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-page-cream text-text-primary transition-colors flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Export as PDF
                    </button>
                  </div>
                )}
              </div>
              <div className="bg-white/10 px-4 sm:px-6 py-2 rounded-2xl sm:rounded-full border border-white/20 text-center w-full sm:w-auto">
                <div className="text-sm text-border-soft">Last Visit</div>
                <div className="text-lg font-bold">{ageText}</div>
              </div>
              <div className="w-full sm:w-auto [&>nav]:bg-none [&>nav]:bg-transparent [&>nav]:shadow-none [&>nav]:px-0 [&>nav]:py-0">
                <AdminNavBar />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">

        {/* Admin Tools Bar */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
          <button
            onClick={() => router.push(`/detail/${namesite}`)}
            className="w-full sm:w-auto justify-center px-4 py-2.5 bg-white hover:bg-page-cream rounded-xl text-sm font-medium transition-colors flex items-center gap-2 text-brand-deep border-2 border-border-soft"
        
        >
            <Eye className="w-4 h-4" />
            View as User
          </button>
          <button
            type="button"
            onClick={() => setShowDataQuality(!showDataQuality)}
            aria-pressed={showDataQuality}
            className={`w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center gap-2 border-2 ${showDataQuality ? 'choice-selected' : 'bg-white hover:bg-page-cream text-brand-deep border-border-soft'}`}
          
          >
            <CheckCircle2 className="w-4 h-4" />
            Data Quality
          </button>
          <div className="w-full sm:flex-1 sm:min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <input
                type="text"
                placeholder="Filter inspections..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border-2 border-input-border-strong rounded-xl text-sm text-text-primary placeholder:text-text-muted classic-field-focus focus:border-brand-primary shadow-sm"
              />
            </div>
          </div>
        </div>

        {/* Data Quality Panel */}
        {showDataQuality && (
          <div className="bg-white rounded-2xl p-6 border-2 border-border-soft shadow-sm">
            <h3 className="text-lg font-bold text-brand-deep mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-brand-primary" />
              Data Quality Analysis
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {inspections.map((response) => {
                const quality = getDataQualityScore(response);
                return (
                  <div key={response.id} className={`border-2 rounded-lg p-4 ${response.is_active ? 'border-border-soft' : 'border-border-soft opacity-50'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-text-muted">
                        {formatDate(getInspectionDate(response), 'medium', { missingLabel: 'No Date' })}
                      </span>
                      <span className={`text-sm font-bold ${quality.score >= 80 ? 'text-success' : quality.score >= 60 ? 'text-warning-ink' : 'text-error'}`}>
                        {quality.score}%
                      </span>
                    </div>
                    {!response.is_active && <div className="text-xs text-error font-semibold mb-1">Inactive</div>}
                    {quality.issues.length > 0 ? (
                      <div className="space-y-1">
                        {quality.issues.map((issue, i) => (
                          <div key={i} className="flex items-center gap-1 text-xs text-text-muted"><AlertTriangle className="w-3 h-3 text-accent-gold" />{issue}</div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 text-xs text-success"><CheckCircle2 className="w-3 h-3" />All data present</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <SiteStatsCards
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          reportCount={activeInspections.length}
          average={average}
          condition={avgText}
          inactiveCount={inspections.length - activeInspections.length}
        />

        {average !== null && (
          <NaturalnessScoreCard
            average={average}
            description="Average across active inspections"
            paddingClassName="p-4 sm:p-8"
          />
        )}

        <SiteViewToggle
          className="flex flex-col sm:flex-row gap-2 sm:gap-1.5"
          viewMode={viewMode}
          onChange={setViewMode}
        />

        {/* ── VIEW BY DATE ── */}
        {viewMode === 'by-date' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-brand-deep flex items-center gap-2">
              <FileText className="w-6 h-6 text-brand-primary" />
              Inspection Reports ({filteredInspections.length}{filterText ? ` of ${inspections.length}` : ''})
            </h2>

            {filteredInspections.length === 0 ? (
              <div className="bg-white rounded-2xl border-2 border-border-soft p-8 text-center text-text-muted">
                No inspections match your filter
              </div>
            ) : (
              filteredInspections.map((response) => {
                const isExpanded = expandedInspections.has(response.id);
                const quality = getDataQualityScore(response);
                const isInactive = !response.is_active;

                return (
                  <InspectionReportCard
                    key={response.id}
                    response={response}
                    expanded={isExpanded}
                    onToggle={() => toggleInspection(response.id)}
                    missingDateLabel="No Date"
                    inactive={isInactive}
                    qualityScore={quality.score}
                    summaryExtra={
                      isInactive && (
                        <span className="px-2 py-0.5 bg-warning-surface text-warning-ink text-xs font-bold rounded-full flex items-center gap-1">
                          <EyeOff className="w-3 h-3" /> Inactive
                        </span>
                      )
                    }
                    actions={
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mx-4 mb-4 sm:mb-0">
                        <button
                          data-testid={`edit-button-${response.id}`}
                          onClick={() => handleOpenEditModal(response)}
                          className="w-full sm:w-auto justify-center flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-text-primary bg-border-soft hover:bg-brand-primary hover:text-white transition-all"
                          title="Edit report"
                        >
                          <Edit3 className="w-4 h-4" /> Edit report
                        </button>
                        <button
                          data-testid={`toggle-active-button-${response.id}`}
                          onClick={() => handleToggleActive(response)}
                          disabled={togglingId === response.id}
                          className={`w-full sm:w-auto justify-center flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${response.is_active ? 'bg-error-surface text-error hover:bg-error-border' : 'bg-positive-surface text-positive-ink hover:bg-positive-border'}`}
                          title={response.is_active ? 'Disable' : 'Enable'}
                        >
                          <Power className="w-4 h-4" />
                          {togglingId === response.id ? 'Updating...' : response.is_active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          data-testid={`archive-report-button-${response.id}`}
                          onClick={() => void handleOpenArchive(response)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800 transition-all hover:bg-amber-100 sm:w-auto"
                          title="Archive report"
                        >
                          <Archive className="h-4 w-4" /> Archive
                        </button>
                      </div>
                    }
                  >
                    <ReportDetails response={response}>
                      {quality.issues.length > 0 && (
                        <div className="border-t-2 border-border-soft pt-4 mt-4">
                          <p className="text-sm font-semibold text-text-muted mb-2 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-accent-gold" />Data Quality: {quality.score}%
                          </p>
                          <div className="space-y-1">
                            {quality.issues.map((issue, i) => (
                              <div key={i} className="text-xs text-text-muted bg-warning-surface rounded px-2 py-1">{issue}</div>
                            ))}
                          </div>
                        </div>
                      )}
                    </ReportDetails>
                  </InspectionReportCard>
                );
              })
            )}
          </div>
        )}

        {viewMode === 'by-question' && (
          <QuestionComparisonView
            inspections={activeInspections}
            expandedQuestions={expandedQuestions}
            onToggleQuestion={toggleQuestion}
            missingDateLabel="No Date"
          />
        )}

        {viewMode === 'image-gallery' && (
          <SiteImageGallery
            items={galleryItems}
            siteName={site.namesite}
            loading={galleryLoading}
            variant="admin"
            searchQuery={gallerySearchQuery}
            onSearchQueryChange={setGallerySearchQuery}
            renderLightboxBeforeLink={(item) => (
              <div>
                <p className="text-xs uppercase tracking-wide text-text-muted mb-1">
                  Storage Path
                </p>
                <p className="text-sm text-text-gray break-all">
                  {item.storage_key}
                </p>
              </div>
            )}
            renderLightboxActions={(item, close) => (
              <div className="pt-2">
                <DeleteImageButton
                  key={`delete-${item.kind}-${item.id}`}
                  attachmentId={item.id}
                  imageKind={item.kind ?? 'attachments'}
                  onDeleted={(deletedId) => {
                    const deletedKind = item.kind;
                    setGalleryItems((prev) =>
                      prev.filter((galleryItem) => !(galleryItem.id === deletedId && galleryItem.kind === deletedKind))
                    );
                    close();
                  }}
                />
              </div>
            )}
          />
        )}

      </div>

      {/* Edit Answers Modal */}
      {editingResponse && (
        <div className="fixed inset-0 bg-brand-deep/60 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b-2 border-border-soft flex-shrink-0">
              <h2 className="text-2xl font-bold text-brand-deep">
                Edit Report: {formatDate(getInspectionDate(editingResponse), 'long', { missingLabel: 'No Date' })}
              </h2>
              <button onClick={() => { setEditingResponse(null); setEditAnswers([]); }} disabled={isSaving} className="w-10 h-10 rounded-xl hover:bg-border-soft flex items-center justify-center transition-colors disabled:opacity-50">
                <X className="w-6 h-6 text-text-muted" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 relative">
              {isSaving && (
                <div className="absolute inset-0 bg-white/80 flex flex-col items-center justify-center z-10 rounded-b-3xl">
                  <Loader2 className="w-12 h-12 text-brand-primary animate-spin mb-4" />
                  <p className="text-brand-primary font-medium text-lg">Saving changes...</p>
                </div>
              )}

              <div className="space-y-6">
                {editSections.map((section, sIdx) => (
                  <div key={sIdx}>
                    {section.sectionTitle && (
                      <h3 className="text-sm font-bold text-brand-primary uppercase tracking-widest mb-3 border-b border-border-soft pb-2">{section.sectionTitle}</h3>
                    )}
                    <div className="space-y-4">
                      {section.answers.map((a) => (
                        <div key={a.question_id} className="bg-page-cream rounded-lg p-4">
                          <label className="block text-sm font-semibold text-brand-deep mb-2">{a.question_text}</label>
                          {a.obs_value !== '' || !a.obs_comm ? (
                            <input
                              type="text"
                              value={a.obs_value}
                              onChange={(e) => handleEditAnswerChange(a.question_id, 'obs_value', e.target.value)}
                              className="w-full border-2 border-input-border-strong rounded-lg p-3 text-text-primary placeholder:text-text-muted classic-field-focus focus:border-brand-primary bg-white"
                              placeholder="Enter value..."
                            />
                          ) : (
                            <textarea
                              value={a.obs_comm}
                              onChange={(e) => handleEditAnswerChange(a.question_id, 'obs_comm', e.target.value)}
                              className="w-full border-2 border-input-border-strong rounded-lg p-3 text-text-primary placeholder:text-text-muted classic-field-focus focus:border-brand-primary min-h-[80px] resize-y bg-white"
                              placeholder="Enter comment..."
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 border-t-2 border-border-soft flex justify-end gap-3 flex-shrink-0">
              <button onClick={() => { setEditingResponse(null); setEditAnswers([]); }} className="px-4 py-2 rounded-xl border-2 border-border-soft text-text-muted hover:bg-page-cream font-medium transition-colors" disabled={isSaving}>
                Cancel
              </button>
              <button onClick={handleSaveEdit} disabled={isSaving} className="px-6 py-2 bg-brand-primary text-white rounded-xl font-semibold hover:bg-brand-deep transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                {isSaving ? (<><Loader2 className="w-4 h-4 animate-spin" />Saving...</>) : (<><Save className="w-4 h-4" />Save Changes</>)}
              </button>
            </div>
          </div>
        </div>
      )}

      <ArchiveReportModal
        report={archiveTarget}
        siteName={site.namesite}
        impact={archiveImpact}
        loading={loadingArchiveImpact}
        archiving={archivingReport}
        error={archiveError}
        reason={archiveReason}
        onReasonChange={setArchiveReason}
        onCancel={handleCloseArchive}
        onConfirm={handleConfirmArchive}
      />

      <PdfExportModal
        open={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        mode="site"
        siteName={namesite}
        // The export reads every unarchived report, so the picker lists them too (#525).
        inspections={inspections}
      />
    </div>
  );
}