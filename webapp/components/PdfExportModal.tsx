'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useDialog } from '@/app/v2/_components/flows/ui';
import { edmontonToday } from '@/lib/dates';
import {
  X,
  Download,
  Loader2,
  FileText,
  Calendar,
  Image as ImageIcon,
  Settings,
  ChevronDown,
  ChevronUp,
  CheckSquare,
  Square,
  MinusSquare,
  AlertCircle,
  Sparkles,
  MapPin,
  Search,
} from 'lucide-react';
import { FormResponse } from '@/utils/supabase/reports';
import { getQuestionsOnline, question } from '@/utils/supabase/forms';
import { formatPdfInspectionDate } from '@/lib/pdf/reportDates';
import { inDateRange } from '@/lib/pdf/dateRange';
import { fetchFormQuestions } from '@/utils/form-actions';
import { usePdfJob } from '@/hooks/usePdfJob';
import PdfOpenLink from '@/components/PdfOpenLink';
import type { PdfRequest } from '@/lib/pdf/types';

/** Questions that identify a person (F011): Q02 emergency details, Q11 email, Q12 steward's name, Q13 guest names, Q14 phone, Q83 non-public details. */
const PERSONAL = /e-?mail|phone|first and last name|steward[’']?s? name|emergency|non[- ]?public/i;

/** The admin site picker also gives the active flag, so an inactive report can be labelled (#525). */
type PdfInspection = FormResponse & { is_active?: boolean | null };

interface PdfExportModalProps {
  open: boolean;
  onClose: () => void;
  mode: 'single' | 'site' | 'multi-site';
  siteName?: string;
  siteNames?: string[];
  responseId?: number;
  inspections?: PdfInspection[];
  subject?: string;
}

interface PdfModalOptions {
  dateFrom: string;
  dateTo: string;
  includeImages: boolean;
  maxImagesPerInspection: number;
  includeEmptyAnswers: boolean;
  includeCoverPage: boolean;
  includeNaturalnessSummary: boolean;
  hiddenQuestionIds: number[];
  sortOrder: 'newest' | 'oldest';
  pageSize: 'LETTER' | 'A4';
  selectedResponseIds: number[] | null;
}

export default function PdfExportModal({ open, ...props }: PdfExportModalProps) {
  return open ? <PdfExportDialog {...props} /> : null;
}

function PdfExportDialog({
  onClose,
  mode,
  siteName,
  siteNames,
  responseId,
  inspections = [],
  subject,
}: Omit<PdfExportModalProps, 'open'>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closedDuringExport = useRef(false);
  const titleId = useId();
  const descriptionId = `${titleId}-description`;
  const reopenDialog = useDialog(dialog, true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedJob, setSubmittedJob] = useState<{ id: string; requestBody: string } | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showQuickOptions, setShowQuickOptions] = useState(true);
  const [selectedSiteNames, setSelectedSiteNames] = useState<string[]>(siteNames ?? []);
  const [siteSearch, setSiteSearch] = useState('');
  const [formQuestions, setFormQuestions] = useState<question[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);

  const [options, setOptions] = useState<PdfModalOptions>({
    dateFrom: '',
    dateTo: '',
    includeImages: false,
    maxImagesPerInspection: 5,
    includeEmptyAnswers: false,
    includeCoverPage: true,
    includeNaturalnessSummary: true,
    hiddenQuestionIds: [],
    sortOrder: 'newest',
    pageSize: 'LETTER',
    selectedResponseIds: null,
  });

  const loadQuestions = () => {
    if (questionsLoading || formQuestions.length > 0) return;
    setQuestionsLoading(true);
    setQuestionsError(null);
    getQuestionsOnline()
      .then((data) => {
        setFormQuestions(data);
      })
      .catch(() => {
        setFormQuestions([]);
        setQuestionsError('The question list did not load. The export includes every question.');
      })
      .finally(() => {
        setQuestionsLoading(false);
      });
  };

  const today = edmontonToday();

  const filteredSiteList = useMemo(() => {
    if (!siteNames) return [];
    if (!siteSearch) return siteNames;
    const lower = siteSearch.toLowerCase();
    return siteNames.filter((name) => name.toLowerCase().includes(lower));
  }, [siteNames, siteSearch]);

  // F011: one click leaves out the questions that hold a person's details. The admin sees them deselected below and can adjust.
  // Read from every question, inactive ones too: a disabled question's old answers still reach the PDF.
  const [personalQuestionIds, setPersonalQuestionIds] = useState<number[]>([]);
  useEffect(() => {
    if (!showAdvanced) return;
    let current = true;
    fetchFormQuestions()
      .then((questions) => {
        if (current) setPersonalQuestionIds(questions.filter((q) => PERSONAL.test(`${q.form_question ?? ''} ${q.subtext ?? ''}`)).map((q) => q.id));
      })
      .catch(() => {
        if (!current) return;
        setPersonalQuestionIds([]);
        setQuestionsError('Personal details could not be checked. Close the export and try again.');
      });
    return () => {
      current = false;
    };
  }, [showAdvanced]);

  const toggleSiteName = (name: string) => {
    setSelectedSiteNames((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const selectAllSites = () => setSelectedSiteNames(siteNames ?? []);
  const deselectAllSites = () => setSelectedSiteNames([]);

  const exportSections = useMemo(() => {
    const grouped = new Map<string, { title: string; questions: Array<{ id: number; text: string }> }>();
    const sorted = [...formQuestions].sort((a, b) => (a.formorder ?? 0) - (b.formorder ?? 0));
    for (const item of sorted) {
      if (!item.sectionTitle) continue;
      const text = item.title?.trim() || item.text?.trim();
      if (!text) continue;
      const entry = { id: item.id, text };
      const existing = grouped.get(item.sectionTitle);
      if (existing) {
        existing.questions.push(entry);
      } else {
        grouped.set(item.sectionTitle, { title: item.sectionTitle, questions: [entry] });
      }
    }
    return Array.from(grouped.values());
  }, [formQuestions]);

  const dateFilteredInspections = useMemo(
    () => inspections.filter((response) => inDateRange(response, options.dateFrom, options.dateTo)),
    [inspections, options.dateFrom, options.dateTo],
  );
  const dateFilteredCount = dateFilteredInspections.length;
  const activeDateFilteredCount = dateFilteredInspections.filter((response) => response.is_active !== false).length;
  const selectedResponseIds = options.selectedResponseIds;
  // "Select all" means every active report. A disabled report is opt-in (#525).
  const previewCount = selectedResponseIds === null
    ? activeDateFilteredCount
    : dateFilteredInspections.filter((response) => selectedResponseIds.includes(response.id)).length;

  const toggleResponseId = (id: number) => {
    setOptions((prev) => {
      const ids = prev.selectedResponseIds ?? inspections
        .filter((response) => response.is_active !== false)
        .map((response) => response.id);
      return {
        ...prev,
        selectedResponseIds: ids.includes(id) ? ids.filter((selectedId) => selectedId !== id) : [...ids, id],
      };
    });
  };

  const isQuestionSelected = (questionId: number) => !options.hiddenQuestionIds.includes(questionId);

  const sectionSelection = (section: { questions: Array<{ id: number }> }) => {
    const selectedCount = section.questions.filter((item) => isQuestionSelected(item.id)).length;
    if (selectedCount === 0) return 'none';
    if (selectedCount === section.questions.length) return 'all';
    return 'some';
  };

  const toggleQuestion = (questionId: number) => {
    setOptions((prev) => {
      const hidden = prev.hiddenQuestionIds.includes(questionId)
        ? prev.hiddenQuestionIds.filter((id) => id !== questionId)
        : [...prev.hiddenQuestionIds, questionId];
      return { ...prev, hiddenQuestionIds: hidden };
    });
  };

  const toggleSectionQuestions = (section: { questions: Array<{ id: number }> }) => {
    setOptions((prev) => {
      const ids = section.questions.map((item) => item.id);
      const allSelected = ids.every((id) => !prev.hiddenQuestionIds.includes(id));
      const hidden = new Set(prev.hiddenQuestionIds);
      if (allSelected) {
        ids.forEach((id) => hidden.add(id));
      } else {
        ids.forEach((id) => hidden.delete(id));
      }
      return { ...prev, hiddenQuestionIds: Array.from(hidden) };
    });
  };

  const visibleSectionTitles = exportSections
    .filter((section) => section.questions.some((item) => isQuestionSelected(item.id)))
    .map((section) => section.title);

  const selectedSections: string[] | 'all' =
    exportSections.length === 0 || visibleSectionTitles.length === exportSections.length
      ? 'all'
      : visibleSectionTitles;

  const noQuestionsSelected = exportSections.length > 0 && visibleSectionTitles.length === 0;

  // Invalid only when BOTH dates are set and from > to
  const dateRangeInvalid = !!(
    options.dateFrom &&
    options.dateTo &&
    new Date(options.dateFrom) > new Date(options.dateTo)
  );

  // Only a single-site export has its reports here; for several sites the count is unknown, not zero (F013).
  const dateRangeNoResults =
    mode === 'site' &&
    !dateRangeInvalid &&
    (options.dateFrom || options.dateTo) &&
    dateFilteredCount === 0;

  let inspectionSelectionHint: string | null = null;
  if (previewCount === 0 && dateFilteredCount > 0) {
    if (selectedResponseIds !== null) {
      inspectionSelectionHint = 'No inspections selected. Please select at least one.';
    } else if (dateFilteredInspections.every((response) => Boolean(response.inspection_no))) {
      inspectionSelectionHint = 'Every report in this range is disabled. Select one to include it.';
    } else {
      inspectionSelectionHint = 'No reports in this range are active. Select one to include it.';
    }
  }

  const apiOptions = {
    dateFrom: options.dateFrom || undefined,
    dateTo: options.dateTo || undefined,
    includeImages: options.includeImages,
    maxImagesPerInspection: options.maxImagesPerInspection,
    includeEmptyAnswers: options.includeEmptyAnswers,
    includeCoverPage: options.includeCoverPage,
    includeNaturalnessSummary: options.includeNaturalnessSummary,
    selectedSections,
    hiddenQuestionIds: options.hiddenQuestionIds,
    sortOrder: options.sortOrder,
    pageSize: options.pageSize,
    selectedResponseIds: selectedResponseIds ?? undefined,
  };
  let request: PdfRequest | null = null;
  if (mode === 'single' && responseId) {
    request = { mode, responseId, options: apiOptions };
  } else if (mode === 'multi-site' && selectedSiteNames.length > 0) {
    request = { mode, siteNames: selectedSiteNames, options: apiOptions };
  } else if (mode === 'site' && siteName) {
    request = { mode, siteName, options: apiOptions };
  }

  const requestBody = request ? JSON.stringify(request) : null;
  const jobId = submittedJob?.requestBody === requestBody ? submittedJob.id : null;
  const job = usePdfJob(jobId);
  const exportError = error ?? (job.status === 'failed' ? job.error : null);
  const preparing = loading || job.status === 'pending';
  const exportDisabled = preparing || (mode === 'site' && previewCount === 0) ||
    (mode === 'multi-site' && selectedSiteNames.length === 0) || dateRangeInvalid || noQuestionsSelected;

  const handleExport = async () => {
    if (exportDisabled) return;
    setLoading(true);
    setError(null);
    setSubmittedJob(null);

    try {
      if (!requestBody) throw new Error('Invalid export configuration');

      const res = await fetch('/api/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: requestBody,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Failed to start export (${res.status})`);
      }

      const result = await res.json();
      if (typeof result.jobId !== 'string' || !result.jobId) {
        throw new Error('The server did not return a PDF job. Try again.');
      }
      setSubmittedJob({ id: result.jobId, requestBody });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start PDF export';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const modeLabel =
    mode === 'single'
      ? 'Single Inspection'
      : mode === 'site'
        ? siteName ?? 'Site inspections'
        : `${selectedSiteNames.length} of ${siteNames?.length ?? 0} Sites`;

  return (
    <dialog
      ref={dialog}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="classic-surface fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none border-0 bg-transparent p-4 items-center justify-center open:flex backdrop:bg-brand-deep/60 backdrop:backdrop-blur-md"
      onCancel={(event) => {
        event.preventDefault();
        if (!loading) onClose();
        else if (!event.cancelable) closedDuringExport.current = true;
      }}
      onClose={(event) => {
        const modal = event.currentTarget;
        // Strict Mode can reopen the dialog before the close event from cleanup arrives.
        if (modal.open || !modal.isConnected) return;

        // The request can finish before the browser delivers the close event.
        const shouldReopen = loading || closedDuringExport.current;
        closedDuringExport.current = false;
        if (shouldReopen) reopenDialog(event);
        else onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && !loading && onClose()}
    >
      <div className="bg-surface-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col">

        {/* Header */}
        <div className="classic-header-gradient px-4 py-5 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <div className="w-10 h-10 shrink-0 bg-white/20 rounded-xl flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0 break-words">
              <h2 id={titleId} className="text-xl font-bold text-white">Export PDF Report</h2>
              <div id={descriptionId} className="text-sm text-border-soft">
                <p>{modeLabel}</p>
                {subject && subject !== modeLabel && <p>{subject}</p>}
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close PDF export"
            onClick={onClose}
            disabled={loading}
            className="grid size-11 shrink-0 place-items-center rounded-xl text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div data-testid="pdf-export-scroll-region" className="min-h-0 flex-1 overflow-y-auto p-4 space-y-3 sm:p-6">

          {/* Quick Options */}
          <div className="bg-page-cream rounded-2xl border-2 border-border-soft">
            <button
              type="button"
              aria-expanded={showQuickOptions}
              onClick={() => setShowQuickOptions(!showQuickOptions)}
              className="w-full flex items-center justify-between px-5 py-5 hover:bg-border-soft/40 rounded-2xl transition-all"
            >
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-brand-primary" />
                <h3 className="text-sm font-bold text-brand-deep uppercase tracking-wide">Quick Options</h3>
              </div>
              {showQuickOptions ? (
                <ChevronUp className="w-4 h-4 text-text-muted" />
              ) : (
                <ChevronDown className="w-4 h-4 text-text-muted" />
              )}
            </button>

            {showQuickOptions && (
              <div className="px-4 pb-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">

                  {/* Score Summary */}
                  <button
                    type="button"
                    aria-pressed={options.includeNaturalnessSummary}
                    aria-labelledby={`${titleId}-score-summary`}
                    aria-describedby={`${titleId}-score-summary-description`}
                    onClick={() => setOptions((p) => ({ ...p, includeNaturalnessSummary: !p.includeNaturalnessSummary }))}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left ${
                      options.includeNaturalnessSummary
                        ? 'bg-page-cream border-brand-primary shadow-sm'
                        : 'bg-page-cream border-border-soft hover:border-brand-sage'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${options.includeNaturalnessSummary ? 'bg-brand-primary' : 'bg-border-soft'}`}>
                      <span className={`text-sm font-bold ${options.includeNaturalnessSummary ? 'text-white' : 'text-text-muted'}`}>N</span>
                    </div>
                    <div>
                      <p id={`${titleId}-score-summary`} className="text-sm font-semibold text-brand-deep">Score Summary</p>
                      <p id={`${titleId}-score-summary-description`} className="text-xs text-text-muted">Naturalness table</p>
                    </div>
                  </button>

                  {/* Cover Page */}
                  <button
                    type="button"
                    aria-pressed={options.includeCoverPage}
                    aria-labelledby={`${titleId}-cover-page`}
                    aria-describedby={`${titleId}-cover-page-description`}
                    onClick={() => setOptions((p) => ({ ...p, includeCoverPage: !p.includeCoverPage }))}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left ${
                      options.includeCoverPage
                        ? 'bg-page-cream border-brand-primary shadow-sm'
                        : 'bg-page-cream border-border-soft hover:border-brand-sage'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${options.includeCoverPage ? 'bg-brand-primary' : 'bg-border-soft'}`}>
                      <Sparkles className={`w-4 h-4 ${options.includeCoverPage ? 'text-white' : 'text-text-muted'}`} />
                    </div>
                    <div>
                      <p id={`${titleId}-cover-page`} className="text-sm font-semibold text-brand-deep">Cover Page</p>
                      <p id={`${titleId}-cover-page-description`} className="text-xs text-text-muted">Title page with summary</p>
                    </div>
                  </button>

                  {/* Include Images */}
                  <button
                    type="button"
                    aria-pressed={options.includeImages}
                    aria-labelledby={`${titleId}-include-images`}
                    aria-describedby={`${titleId}-include-images-description`}
                    onClick={() => setOptions((p) => ({ ...p, includeImages: !p.includeImages }))}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left ${
                      options.includeImages
                        ? 'bg-page-cream border-brand-primary shadow-sm'
                        : 'bg-page-cream border-border-soft hover:border-brand-sage'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${options.includeImages ? 'bg-brand-primary' : 'bg-border-soft'}`}>
                      <ImageIcon className={`w-4 h-4 ${options.includeImages ? 'text-white' : 'text-text-muted'}`} />
                    </div>
                    <div>
                      <p id={`${titleId}-include-images`} className="text-sm font-semibold text-brand-deep">Include Images</p>
                      <p id={`${titleId}-include-images-description`} className="text-xs text-text-muted">{options.includeImages ? `Max ${options.maxImagesPerInspection}/inspection` : 'Off'}</p>
                    </div>
                  </button>

                  {/* Empty Answers */}
                  <button
                    type="button"
                    aria-pressed={options.includeEmptyAnswers}
                    aria-labelledby={`${titleId}-empty-answers`}
                    aria-describedby={`${titleId}-empty-answers-description`}
                    onClick={() => setOptions((p) => ({ ...p, includeEmptyAnswers: !p.includeEmptyAnswers }))}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left ${
                      options.includeEmptyAnswers
                        ? 'bg-page-cream border-brand-primary shadow-sm'
                        : 'bg-page-cream border-border-soft hover:border-brand-sage'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${options.includeEmptyAnswers ? 'bg-brand-primary' : 'bg-border-soft'}`}>
                      <span className={`text-sm font-bold ${options.includeEmptyAnswers ? 'text-white' : 'text-text-muted'}`}>?</span>
                    </div>
                    <div>
                      <p id={`${titleId}-empty-answers`} className="text-sm font-semibold text-brand-deep">Empty Answers</p>
                      <p id={`${titleId}-empty-answers-description`} className="text-xs text-text-muted">{options.includeEmptyAnswers ? 'Show all fields' : 'Only answered'}</p>
                    </div>
                  </button>

                </div>

                {/* Max Images Slider - inline below grid when images enabled */}
                {options.includeImages && (
                  <div className="px-1">
                    <label htmlFor={`${titleId}-max-images`} className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-2 block">
                      Max images per inspection: {options.maxImagesPerInspection}
                    </label>
                    <input
                      id={`${titleId}-max-images`}
                      type="range"
                      min={1}
                      max={20}
                      value={options.maxImagesPerInspection}
                      onChange={(e) => setOptions((p) => ({ ...p, maxImagesPerInspection: parseInt(e.target.value) }))}
                      className="w-full accent-brand-primary"
                    />
                    <div className="flex justify-between text-xs text-text-muted">
                      <span>1</span>
                      <span>20</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Site Selection (multi-site mode) */}
          {mode === 'multi-site' && siteNames && siteNames.length > 0 && (
            <div className="bg-page-cream rounded-2xl p-5 border-2 border-border-soft">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-brand-primary" />
                  <h3 className="text-sm font-bold text-brand-deep uppercase tracking-wide">Select Sites</h3>
                  <span className="text-xs text-text-muted font-medium">
                    ({selectedSiteNames.length} of {siteNames.length} selected)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={selectAllSites}
                    className="text-xs font-semibold text-brand-primary hover:text-brand-deep transition-colors"
                  >
                    Select all
                  </button>
                  <span className="text-xs text-text-muted">|</span>
                  <button
                    onClick={deselectAllSites}
                    className="text-xs font-semibold text-brand-primary hover:text-brand-deep transition-colors"
                  >
                    Deselect all
                  </button>
                </div>
              </div>

              {selectedSiteNames.length === 0 && (
                <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-error-surface rounded-xl">
                  <AlertCircle className="w-4 h-4 text-error flex-shrink-0" />
                  <p className="text-xs text-error">No sites selected. Please select at least one site.</p>
                </div>
              )}

              {siteNames.length > 10 && (
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                  <input
                    aria-label="Search sites"
                    type="text"
                    placeholder="Search sites..."
                    value={siteSearch}
                    onChange={(e) => setSiteSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border-2 border-input-border-strong rounded-xl text-sm text-text-primary placeholder:text-text-muted classic-field-focus focus:border-brand-primary bg-white"
                  />
                </div>
              )}

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {filteredSiteList.map((name) => {
                  const isSelected = selectedSiteNames.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleSiteName(name)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
                        isSelected
                          ? 'bg-white border-2 border-brand-primary shadow-sm'
                          : 'bg-white/50 border-2 border-transparent hover:border-border-soft'
                      }`}
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-brand-primary flex-shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-text-muted flex-shrink-0" />
                      )}
                      <p className="text-sm font-medium text-brand-deep">{name}</p>
                    </button>
                  );
                })}
                {filteredSiteList.length === 0 && siteSearch && (
                  <p className="text-sm text-text-muted text-center py-3">No sites match &ldquo;{siteSearch}&rdquo;</p>
                )}
              </div>
            </div>
          )}

          {/* Date Range */}
          {mode !== 'single' && (
            <div className="bg-page-cream rounded-2xl p-5 border-2 border-border-soft">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-5 h-5 text-brand-primary" />
                <h3 className="text-sm font-bold text-brand-deep uppercase tracking-wide">Date Range</h3>
              </div>
              
              {dateRangeInvalid && (
                <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-error-surface rounded-xl">
                  <AlertCircle className="w-4 h-4 text-error flex-shrink-0" />
                  <p className="text-xs text-error">Start date cannot be after end date.</p>
                </div>
              )}

              {/* Error: valid range but no inspections fall in it
                  Only shown when it's the date filter causing zero results,
                  not manual deselection by the user */}
              {dateRangeNoResults && (
                <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-error-surface rounded-xl">
                  <AlertCircle className="w-4 h-4 text-error flex-shrink-0" />
                  <p className="text-xs text-error">No inspections match this date range.</p>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${titleId}-from`} className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-1 block">From</label>
                  <input
                    id={`${titleId}-from`}
                    type="date"
                    max={today}
                    value={options.dateFrom}
                    onChange={(e) => setOptions((p) => ({ ...p, dateFrom: e.target.value }))}
                    className="w-full border-2 border-input-border-strong rounded-xl px-3 py-2.5 text-sm text-text-primary classic-field-focus focus:border-brand-primary bg-white"
                  />
                </div>
                <div>
                  <label htmlFor={`${titleId}-to`} className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-1 block">To</label>
                  <input
                    id={`${titleId}-to`}
                    type="date"
                    max={today}
                    value={options.dateTo}
                    onChange={(e) => setOptions((p) => ({ ...p, dateTo: e.target.value }))}
                    className="w-full border-2 border-input-border-strong rounded-xl px-3 py-2.5 text-sm text-text-primary classic-field-focus focus:border-brand-primary bg-white"
                  />
                </div>
              </div>
              {(options.dateFrom || options.dateTo) && (
                <button
                  onClick={() => setOptions((p) => ({ ...p, dateFrom: '', dateTo: '' }))}
                  className="mt-2 text-xs text-brand-primary hover:text-brand-deep font-medium underline"
                >
                  Clear dates
                </button>
              )}
            </div>
          )}

          {/* Inspection Selection */}
          
          {mode === 'site' && inspections.length > 0 && (
            <div className="bg-page-cream rounded-2xl p-5 border-2 border-border-soft">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-brand-primary" />
                  <h3 className="text-sm font-bold text-brand-deep uppercase tracking-wide">Select Inspections</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, selectedResponseIds: null }))}
                    className="min-h-11 text-sm font-semibold text-brand-primary hover:underline"
                  >
                    Select all active
                  </button>
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, selectedResponseIds: [] }))}
                    className="min-h-11 text-sm font-semibold text-brand-primary hover:underline"
                  >
                    Deselect all
                  </button>
                </div>
              </div>

              {inspectionSelectionHint && (
                <div role="status" className="flex items-center gap-2 mb-3 px-3 py-2 bg-error-surface rounded-xl">
                  <AlertCircle aria-hidden="true" className="w-4 h-4 text-error flex-shrink-0" />
                  <p className="text-xs text-error">{inspectionSelectionHint}</p>
                </div>
              )}

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {dateFilteredInspections.map((r) => {
                  const isSelected =
                    selectedResponseIds === null
                      ? r.is_active !== false
                      : selectedResponseIds.includes(r.id);

                  const dateStr = formatPdfInspectionDate(r, 'short') ?? 'No date';
                  // #525: the export includes these reports, so say why one is not an ordinary report.
                  const inactiveLabel =
                    r.is_active === false ? (r.inspection_no ? 'Disabled' : 'Not published') : null;

                  return (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleResponseId(r.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
                        isSelected
                          ? 'bg-white border-2 border-brand-primary shadow-sm'
                          : 'bg-white/50 border-2 border-transparent hover:border-border-soft'
                      }`}
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-brand-primary flex-shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-text-muted flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-brand-deep">{dateStr}</p>
                        {inactiveLabel && (
                          <p className="text-xs font-semibold text-error">{inactiveLabel}</p>
                        )}
                        <p className="text-xs text-text-muted truncate">
                          {r.steward && `Steward: ${r.steward}`}
                          {r.steward && r.naturalness_score && ' · '}
                          {r.naturalness_score && `Score: ${r.naturalness_score}`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Advanced Options */}
          <div className="bg-page-cream rounded-2xl border-2 border-border-soft">
            <button
              type="button"
              aria-expanded={showAdvanced}
              onClick={() => {
                const nextOpen = !showAdvanced;
                setShowAdvanced(nextOpen);
                if (nextOpen) loadQuestions();
              }}
              className="w-full flex items-center justify-between px-5 py-5 hover:bg-border-soft/40 rounded-2xl transition-all"
            >
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-brand-primary" />
                <h3 className="text-sm font-bold text-brand-deep uppercase tracking-wide">Advanced Options</h3>
              </div>
              {showAdvanced ? (
                <ChevronUp className="w-4 h-4 text-text-muted" />
              ) : (
                <ChevronDown className="w-4 h-4 text-text-muted" />
              )}
            </button>

            {showAdvanced && (
              <div className="px-4 pb-4 space-y-4">

                {/* Sort Order */}
                <div>
                  <label className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-2 block">Sort Order</label>
                  <div className="flex gap-2">
                    {(['newest', 'oldest'] as const).map((order) => (
                      <button
                        key={order}
                        type="button"
                        aria-pressed={options.sortOrder === order}
                        onClick={() => setOptions((p) => ({ ...p, sortOrder: order }))}
                        className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border-2 ${
                          options.sortOrder === order
                            ? 'bg-brand-primary text-white border-brand-primary'
                            : 'bg-white text-text-muted border-border-soft hover:border-brand-sage'
                        }`}
                      >
                        {order === 'newest' ? 'Newest First' : 'Oldest First'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Page Size */}
                <div>
                  <label className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-2 block">Page Size</label>
                  <div className="flex gap-2">
                    {(['LETTER', 'A4'] as const).map((size) => (
                      <button
                        key={size}
                        type="button"
                        aria-pressed={options.pageSize === size}
                        onClick={() => setOptions((p) => ({ ...p, pageSize: size }))}
                        className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border-2 ${
                          options.pageSize === size
                            ? 'bg-brand-primary text-white border-brand-primary'
                            : 'bg-white text-text-muted border-border-soft hover:border-brand-sage'
                        }`}
                      >
                        {size === 'LETTER' ? 'US Letter' : 'A4'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sections and questions */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">Sections</label>
                    {personalQuestionIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setOptions((p) => ({ ...p, hiddenQuestionIds: Array.from(new Set([...p.hiddenQuestionIds, ...personalQuestionIds])) }))}
                        className="text-xs font-semibold text-brand-primary hover:text-brand-deep transition-colors"
                      >
                        Leave out personal details
                      </button>
                    )}
                    {exportSections.length > 0 && (
                      <button
                        onClick={() => setOptions((p) => ({ ...p, hiddenQuestionIds: [] }))}
                        className="text-xs font-semibold text-brand-primary hover:text-brand-deep transition-colors"
                      >
                        {options.hiddenQuestionIds.length === 0 ? 'All selected' : 'Select all'}
                      </button>
                    )}
                  </div>

                  {questionsLoading && (
                    <p className="text-xs text-text-muted">Loading questions...</p>
                  )}

                  {questionsError && (
                    <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-error-surface rounded-xl">
                      <AlertCircle className="w-4 h-4 text-error flex-shrink-0" />
                      <p className="text-xs text-error">{questionsError}</p>
                    </div>
                  )}

                  {noQuestionsSelected && (
                    <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-error-surface rounded-xl">
                      <AlertCircle className="w-4 h-4 text-error flex-shrink-0" />
                      <p className="text-xs text-error">At least one question must be selected.</p>
                    </div>
                  )}

                  {exportSections.length > 0 && (
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                      {exportSections.map((section) => {
                        const selection = sectionSelection(section);
                        const selectedBox = 'bg-white border-2 border-brand-primary shadow-sm';
                        const idleBox = 'bg-white/50 border-2 border-transparent hover:border-border-soft';
                        return (
                          <div key={section.title} className="space-y-2">
                            <button
                              type="button"
                              aria-pressed={selection === 'some' ? 'mixed' : selection === 'all'}
                              onClick={() => toggleSectionQuestions(section)}
                              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
                                selection === 'none' ? idleBox : selectedBox
                              }`}
                            >
                              {selection === 'all' ? (
                                <CheckSquare className="w-4 h-4 text-brand-primary flex-shrink-0" />
                              ) : selection === 'some' ? (
                                <MinusSquare className="w-4 h-4 text-brand-primary flex-shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-text-muted flex-shrink-0" />
                              )}
                              <p className={`text-sm ${selection === 'none' ? 'font-medium text-brand-deep' : 'font-bold text-brand-primary'}`}>
                                {section.title}
                              </p>
                            </button>
                            <div className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
                                selection === 'none' ? idleBox : selectedBox
                              }`}>
                              {section.questions.map((item) => {
                                const selected = isQuestionSelected(item.id);
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => toggleQuestion(item.id)}
                                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-left transition-all }`}
                                  >
                                    {selected ? (
                                      <CheckSquare className="w-4 h-4 text-brand-primary flex-shrink-0" />
                                    ) : (
                                      <Square className="w-4 h-4 text-text-muted flex-shrink-0" />
                                    )}
                                    <p className={`text-sm ${selected ? 'font-bold text-brand-primary' : 'text-text-muted'}`}>
                                      {item.text}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div data-testid="pdf-export-footer" className="border-t-2 border-border-soft px-4 py-4 sm:px-6 flex-shrink-0">
          {exportError && (
            <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-error-surface rounded-xl">
              <AlertCircle className="w-4 h-4 text-error flex-shrink-0" />
              <p role="alert" className="text-sm text-error">{exportError}</p>
            </div>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p role="status" className="text-sm text-text-muted">
              {mode === 'single'
                ? '1 inspection'
                : mode === 'multi-site'
                  ? `${selectedSiteNames.length} site${selectedSiteNames.length !== 1 ? 's' : ''} selected`
                  : `${previewCount} inspection${previewCount !== 1 ? 's' : ''}`}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                onClick={onClose}
                disabled={loading}
                className="px-5 py-2.5 rounded-xl border-2 border-border-soft text-text-muted hover:bg-page-cream font-medium transition-colors disabled:opacity-50"
              >
                {jobId ? 'Close' : 'Cancel'}
              </button>
              <button
                onClick={handleExport}
                disabled={exportDisabled}
                className="px-6 py-2.5 classic-action-gradient text-white rounded-xl font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {preparing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Export PDF
                  </>
                )}
              </button>
            </div>
          </div>
          {job.status === 'complete' && jobId && (
            <div role="status" className="mt-3 text-sm text-brand-deep">
              <p>Your PDF is ready.</p>
              <PdfOpenLink jobId={jobId} className="mt-1 inline-flex min-h-11 items-center font-semibold text-brand-primary underline" />
            </div>
          )}
        </div>

      </div>
    </dialog>
  );
}
