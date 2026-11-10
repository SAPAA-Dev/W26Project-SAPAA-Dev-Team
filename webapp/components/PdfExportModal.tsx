'use client';

import React, { useState, useMemo, useEffect} from 'react';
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
import { FormResponse, getQuestionsOnline, question } from '@/utils/supabase/queries';
import { formatPdfInspectionDate } from '@/lib/pdf/reportDates';
import { inDateRange } from '@/lib/pdf/dateRange';
import { fetchFormQuestions } from '@/utils/form-actions';

/** Questions that identify a person (F011): Q02 emergency details, Q11 email, Q12 steward's name, Q13 guest names, Q14 phone, Q83 non-public details. */
const PERSONAL = /e-?mail|phone|first and last name|steward[’']?s? name|emergency|non[- ]?public/i;

interface PdfExportModalProps {
  open: boolean;
  onClose: () => void;
  mode: 'single' | 'site' | 'multi-site';
  siteName?: string;
  siteNames?: string[];
  responseId?: number;
  inspections?: FormResponse[];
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
  selectedResponseIds: number[];
}

export default function PdfExportModal({
  open,
  onClose,
  mode,
  siteName,
  siteNames,
  responseId,
  inspections = [],
}: PdfExportModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showQuickOptions, setShowQuickOptions] = useState(true);
  const [selectedSiteNames, setSelectedSiteNames] = useState<string[]>([]);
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
    selectedResponseIds: [],
  });

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resets the site selection each time the modal opens
      setSelectedSiteNames(siteNames ?? []);
      setSiteSearch('');
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open, siteNames]);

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
    if (!open || !showAdvanced) return;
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
  }, [open, showAdvanced]);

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
  const previewCount = options.selectedResponseIds.length
    ? dateFilteredInspections.filter((response) => options.selectedResponseIds.includes(response.id)).length
    : dateFilteredCount;

  const toggleResponseId = (id: number) => {
    setOptions((prev) => {
      if (prev.selectedResponseIds.length === 0) {
        const allExcept = inspections.map((r) => r.id).filter((x) => x !== id);
        return { ...prev, selectedResponseIds: allExcept };
      }
      const ids = prev.selectedResponseIds.includes(id)
        ? prev.selectedResponseIds.filter((x) => x !== id)
        : [...prev.selectedResponseIds, id];
      const allIds = inspections.map((r) => r.id);
      const isAllSelected = allIds.every((x) => ids.includes(x));
      return { ...prev, selectedResponseIds: isAllSelected ? [] : ids };
    });
  };

  const selectAllResponses = () => {
    setOptions((prev) => ({ ...prev, selectedResponseIds: [] }));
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

  const noInspectionsSelected =
    options.selectedResponseIds.length > 0 &&
    previewCount === 0 &&
    dateFilteredCount > 0;

  const handleExport = async () => {
    setLoading(true);
    setError(null);

    try {
      let body: Record<string, unknown>;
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
        selectedResponseIds: options.selectedResponseIds.length > 0 ? options.selectedResponseIds : undefined,
      };

      if (mode === 'single' && responseId) {
        body = { mode: 'single', responseId, options: apiOptions };
      } else if (mode === 'multi-site' && selectedSiteNames.length > 0) {
        body = { mode: 'multi-site', siteNames: selectedSiteNames, options: apiOptions };
      } else if (mode === 'site' && siteName) {
        body = { mode: 'site', siteName, options: apiOptions };
      } else {
        throw new Error('Invalid export configuration');
      }

      const res = await fetch('/api/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Failed to start export (${res.status})`);
      }

      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start PDF export';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  const modeLabel =
    mode === 'single'
      ? 'Single Inspection'
      : mode === 'site'
        ? `${siteName}`
        : `${selectedSiteNames.length} of ${siteNames?.length ?? 0} Sites`;

  return (
    <div
      className="fixed inset-0 bg-[#254431]/60 backdrop-blur-md flex items-center justify-center p-4 z-50"
      onClick={(e) => e.target === e.currentTarget && !loading && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">

        {/* Header */}
        <div className="bg-gradient-to-r from-[#254431] to-[#356B43] px-6 py-5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Export PDF Report</h2>
              <p className="text-sm text-[#86A98A]">{modeLabel}</p>
            </div>
          </div>
          <button
            onClick={() => !loading && onClose()}
            className="text-white/60 hover:text-white transition-colors p-1"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">

          {/* Quick Options */}
          <div className="bg-[#F7F2EA] rounded-2xl border-2 border-[#E4EBE4]">
            <button
              onClick={() => setShowQuickOptions(!showQuickOptions)}
              className="w-full flex items-center justify-between px-5 py-5 hover:bg-[#E4EBE4]/40 rounded-2xl transition-all"
            >
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-[#356B43]" />
                <h3 className="text-sm font-bold text-[#254431] uppercase tracking-wide">Quick Options</h3>
              </div>
              {showQuickOptions ? (
                <ChevronUp className="w-4 h-4 text-[#5B655D]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#5B655D]" />
              )}
            </button>

            {showQuickOptions && (
              <div className="px-4 pb-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">

                  {/* Score Summary */}
                  <button
                    onClick={() => setOptions((p) => ({ ...p, includeNaturalnessSummary: !p.includeNaturalnessSummary }))}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left ${
                      options.includeNaturalnessSummary
                        ? 'bg-[#F7F2EA] border-[#356B43] shadow-sm'
                        : 'bg-[#F7F2EA] border-[#E4EBE4] hover:border-[#86A98A]'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${options.includeNaturalnessSummary ? 'bg-[#356B43]' : 'bg-[#E4EBE4]'}`}>
                      <span className={`text-sm font-bold ${options.includeNaturalnessSummary ? 'text-white' : 'text-[#5B655D]'}`}>N</span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#254431]">Score Summary</p>
                      <p className="text-xs text-[#5B655D]">Naturalness table</p>
                    </div>
                  </button>

                  {/* Cover Page */}
                  <button
                    onClick={() => setOptions((p) => ({ ...p, includeCoverPage: !p.includeCoverPage }))}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left ${
                      options.includeCoverPage
                        ? 'bg-[#F7F2EA] border-[#356B43] shadow-sm'
                        : 'bg-[#F7F2EA] border-[#E4EBE4] hover:border-[#86A98A]'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${options.includeCoverPage ? 'bg-[#356B43]' : 'bg-[#E4EBE4]'}`}>
                      <Sparkles className={`w-4 h-4 ${options.includeCoverPage ? 'text-white' : 'text-[#5B655D]'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#254431]">Cover Page</p>
                      <p className="text-xs text-[#5B655D]">Title page with summary</p>
                    </div>
                  </button>

                  {/* Include Images */}
                  <button
                    onClick={() => setOptions((p) => ({ ...p, includeImages: !p.includeImages }))}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left ${
                      options.includeImages
                        ? 'bg-[#F7F2EA] border-[#356B43] shadow-sm'
                        : 'bg-[#F7F2EA] border-[#E4EBE4] hover:border-[#86A98A]'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${options.includeImages ? 'bg-[#356B43]' : 'bg-[#E4EBE4]'}`}>
                      <ImageIcon className={`w-4 h-4 ${options.includeImages ? 'text-white' : 'text-[#5B655D]'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#254431]">Include Images</p>
                      <p className="text-xs text-[#5B655D]">{options.includeImages ? `Max ${options.maxImagesPerInspection}/inspection` : 'Off'}</p>
                    </div>
                  </button>

                  {/* Empty Answers */}
                  <button
                    onClick={() => setOptions((p) => ({ ...p, includeEmptyAnswers: !p.includeEmptyAnswers }))}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left ${
                      options.includeEmptyAnswers
                        ? 'bg-[#F7F2EA] border-[#356B43] shadow-sm'
                        : 'bg-[#F7F2EA] border-[#E4EBE4] hover:border-[#86A98A]'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${options.includeEmptyAnswers ? 'bg-[#356B43]' : 'bg-[#E4EBE4]'}`}>
                      <span className={`text-sm font-bold ${options.includeEmptyAnswers ? 'text-white' : 'text-[#5B655D]'}`}>?</span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#254431]">Empty Answers</p>
                      <p className="text-xs text-[#5B655D]">{options.includeEmptyAnswers ? 'Show all fields' : 'Only answered'}</p>
                    </div>
                  </button>

                </div>

                {/* Max Images Slider - inline below grid when images enabled */}
                {options.includeImages && (
                  <div className="px-1">
                    <label className="text-xs font-semibold text-[#5B655D] uppercase tracking-wide mb-2 block">
                      Max images per inspection: {options.maxImagesPerInspection}
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={20}
                      value={options.maxImagesPerInspection}
                      onChange={(e) => setOptions((p) => ({ ...p, maxImagesPerInspection: parseInt(e.target.value) }))}
                      className="w-full accent-[#356B43]"
                    />
                    <div className="flex justify-between text-xs text-[#5B655D]">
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
            <div className="bg-[#F7F2EA] rounded-2xl p-5 border-2 border-[#E4EBE4]">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#356B43]" />
                  <h3 className="text-sm font-bold text-[#254431] uppercase tracking-wide">Select Sites</h3>
                  <span className="text-xs text-[#5B655D] font-medium">
                    ({selectedSiteNames.length} of {siteNames.length} selected)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={selectAllSites}
                    className="text-xs font-semibold text-[#356B43] hover:text-[#254431] transition-colors"
                  >
                    Select all
                  </button>
                  <span className="text-xs text-[#5B655D]">|</span>
                  <button
                    onClick={deselectAllSites}
                    className="text-xs font-semibold text-[#356B43] hover:text-[#254431] transition-colors"
                  >
                    Deselect all
                  </button>
                </div>
              </div>

              {selectedSiteNames.length === 0 && (
                <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-[#FEE2E2] rounded-xl">
                  <AlertCircle className="w-4 h-4 text-[#B91C1C] flex-shrink-0" />
                  <p className="text-xs text-[#B91C1C]">No sites selected. Please select at least one site.</p>
                </div>
              )}

              {siteNames.length > 10 && (
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5B655D]" />
                  <input
                    type="text"
                    placeholder="Search sites..."
                    value={siteSearch}
                    onChange={(e) => setSiteSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border-2 border-[#E4EBE4] rounded-xl text-sm text-[#1E2520] placeholder:text-[#5B655D] focus:outline-none focus:ring-2 focus:ring-[#356B43] focus:border-[#356B43] bg-white"
                  />
                </div>
              )}

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {filteredSiteList.map((name) => {
                  const isSelected = selectedSiteNames.includes(name);
                  return (
                    <button
                      key={name}
                      onClick={() => toggleSiteName(name)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
                        isSelected
                          ? 'bg-white border-2 border-[#356B43] shadow-sm'
                          : 'bg-white/50 border-2 border-transparent hover:border-[#E4EBE4]'
                      }`}
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-[#356B43] flex-shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[#5B655D] flex-shrink-0" />
                      )}
                      <p className="text-sm font-medium text-[#254431]">{name}</p>
                    </button>
                  );
                })}
                {filteredSiteList.length === 0 && siteSearch && (
                  <p className="text-sm text-[#5B655D] text-center py-3">No sites match &ldquo;{siteSearch}&rdquo;</p>
                )}
              </div>
            </div>
          )}

          {/* Date Range */}
          {mode !== 'single' && (
            <div className="bg-[#F7F2EA] rounded-2xl p-5 border-2 border-[#E4EBE4]">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-5 h-5 text-[#356B43]" />
                <h3 className="text-sm font-bold text-[#254431] uppercase tracking-wide">Date Range</h3>
              </div>
              
              {dateRangeInvalid && (
                <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-[#FEE2E2] rounded-xl">
                  <AlertCircle className="w-4 h-4 text-[#B91C1C] flex-shrink-0" />
                  <p className="text-xs text-[#B91C1C]">Start date cannot be after end date.</p>
                </div>
              )}

              {/* Error: valid range but no inspections fall in it
                  Only shown when it's the date filter causing zero results,
                  not manual deselection by the user */}
              {dateRangeNoResults && (
                <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-[#FEE2E2] rounded-xl">
                  <AlertCircle className="w-4 h-4 text-[#B91C1C] flex-shrink-0" />
                  <p className="text-xs text-[#B91C1C]">No inspections match this date range.</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#5B655D] uppercase tracking-wide mb-1 block">From</label>
                  <input
                    type="date"
                    max={today}
                    value={options.dateFrom}
                    onChange={(e) => setOptions((p) => ({ ...p, dateFrom: e.target.value }))}
                    className="w-full border-2 border-[#E4EBE4] rounded-xl px-3 py-2.5 text-sm text-[#1E2520] focus:outline-none focus:ring-2 focus:ring-[#356B43] focus:border-[#356B43] bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5B655D] uppercase tracking-wide mb-1 block">To</label>
                  <input
                    type="date"
                    max={today}
                    value={options.dateTo}
                    onChange={(e) => setOptions((p) => ({ ...p, dateTo: e.target.value }))}
                    className="w-full border-2 border-[#E4EBE4] rounded-xl px-3 py-2.5 text-sm text-[#1E2520] focus:outline-none focus:ring-2 focus:ring-[#356B43] focus:border-[#356B43] bg-white"
                  />
                </div>
              </div>
              {(options.dateFrom || options.dateTo) && (
                <button
                  onClick={() => setOptions((p) => ({ ...p, dateFrom: '', dateTo: '' }))}
                  className="mt-2 text-xs text-[#356B43] hover:text-[#254431] font-medium underline"
                >
                  Clear dates
                </button>
              )}
            </div>
          )}

          {/* Inspection Selection */}
          
          {mode === 'site' && inspections.length > 0 && (
            <div className="bg-[#F7F2EA] rounded-2xl p-5 border-2 border-[#E4EBE4]">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#356B43]" />
                  <h3 className="text-sm font-bold text-[#254431] uppercase tracking-wide">Select Inspections</h3>
                </div>
                <button
                  onClick={selectAllResponses}
                  className="text-xs font-semibold text-[#356B43] hover:text-[#254431] transition-colors"
                >
                  {options.selectedResponseIds.length === 0 ? 'All selected' : 'Select all'}
                </button>
              </div>

              {/* Error: user explicitly deselected all inspections
                  but the date range itself still has results */}
              {noInspectionsSelected && (
                <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-[#FEE2E2] rounded-xl">
                  <AlertCircle className="w-4 h-4 text-[#B91C1C] flex-shrink-0" />
                  <p className="text-xs text-[#B91C1C]">No inspections selected. Please select at least one.</p>
                </div>
              )}

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {dateFilteredInspections.map((r) => {
                  const isSelected =
                    options.selectedResponseIds.length === 0 || options.selectedResponseIds.includes(r.id);

                  const dateStr = formatPdfInspectionDate(r, 'short') ?? 'No date';

                  return (
                    <button
                      key={r.id}
                      onClick={() => toggleResponseId(r.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
                        isSelected
                          ? 'bg-white border-2 border-[#356B43] shadow-sm'
                          : 'bg-white/50 border-2 border-transparent hover:border-[#E4EBE4]'
                      }`}
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-[#356B43] flex-shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[#5B655D] flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#254431]">{dateStr}</p>
                        <p className="text-xs text-[#5B655D] truncate">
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
          <div className="bg-[#F7F2EA] rounded-2xl border-2 border-[#E4EBE4]">
            <button
              onClick={() => {
                const nextOpen = !showAdvanced;
                setShowAdvanced(nextOpen);
                if (nextOpen) loadQuestions();
              }}
              className="w-full flex items-center justify-between px-5 py-5 hover:bg-[#E4EBE4]/40 rounded-2xl transition-all"
            >
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-[#356B43]" />
                <h3 className="text-sm font-bold text-[#254431] uppercase tracking-wide">Advanced Options</h3>
              </div>
              {showAdvanced ? (
                <ChevronUp className="w-4 h-4 text-[#5B655D]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#5B655D]" />
              )}
            </button>

            {showAdvanced && (
              <div className="px-4 pb-4 space-y-4">

                {/* Sort Order */}
                <div>
                  <label className="text-xs font-semibold text-[#5B655D] uppercase tracking-wide mb-2 block">Sort Order</label>
                  <div className="flex gap-2">
                    {(['newest', 'oldest'] as const).map((order) => (
                      <button
                        key={order}
                        onClick={() => setOptions((p) => ({ ...p, sortOrder: order }))}
                        className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border-2 ${
                          options.sortOrder === order
                            ? 'bg-[#356B43] text-white border-[#356B43]'
                            : 'bg-white text-[#5B655D] border-[#E4EBE4] hover:border-[#86A98A]'
                        }`}
                      >
                        {order === 'newest' ? 'Newest First' : 'Oldest First'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Page Size */}
                <div>
                  <label className="text-xs font-semibold text-[#5B655D] uppercase tracking-wide mb-2 block">Page Size</label>
                  <div className="flex gap-2">
                    {(['LETTER', 'A4'] as const).map((size) => (
                      <button
                        key={size}
                        onClick={() => setOptions((p) => ({ ...p, pageSize: size }))}
                        className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border-2 ${
                          options.pageSize === size
                            ? 'bg-[#356B43] text-white border-[#356B43]'
                            : 'bg-white text-[#5B655D] border-[#E4EBE4] hover:border-[#86A98A]'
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
                    <label className="text-xs font-semibold text-[#5B655D] uppercase tracking-wide">Sections</label>
                    {personalQuestionIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setOptions((p) => ({ ...p, hiddenQuestionIds: Array.from(new Set([...p.hiddenQuestionIds, ...personalQuestionIds])) }))}
                        className="text-xs font-semibold text-[#356B43] hover:text-[#254431] transition-colors"
                      >
                        Leave out personal details
                      </button>
                    )}
                    {exportSections.length > 0 && (
                      <button
                        onClick={() => setOptions((p) => ({ ...p, hiddenQuestionIds: [] }))}
                        className="text-xs font-semibold text-[#356B43] hover:text-[#254431] transition-colors"
                      >
                        {options.hiddenQuestionIds.length === 0 ? 'All selected' : 'Select all'}
                      </button>
                    )}
                  </div>

                  {questionsLoading && (
                    <p className="text-xs text-[#5B655D]">Loading questions...</p>
                  )}

                  {questionsError && (
                    <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-[#FEE2E2] rounded-xl">
                      <AlertCircle className="w-4 h-4 text-[#B91C1C] flex-shrink-0" />
                      <p className="text-xs text-[#B91C1C]">{questionsError}</p>
                    </div>
                  )}

                  {noQuestionsSelected && (
                    <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-[#FEE2E2] rounded-xl">
                      <AlertCircle className="w-4 h-4 text-[#B91C1C] flex-shrink-0" />
                      <p className="text-xs text-[#B91C1C]">At least one question must be selected.</p>
                    </div>
                  )}

                  {exportSections.length > 0 && (
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                      {exportSections.map((section) => {
                        const selection = sectionSelection(section);
                        const selectedBox = 'bg-white border-2 border-[#356B43] shadow-sm';
                        const idleBox = 'bg-white/50 border-2 border-transparent hover:border-[#E4EBE4]';
                        return (
                          <div key={section.title} className="space-y-2">
                            <button
                              onClick={() => toggleSectionQuestions(section)}
                              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
                                selection === 'none' ? idleBox : selectedBox
                              }`}
                            >
                              {selection === 'all' ? (
                                <CheckSquare className="w-4 h-4 text-[#356B43] flex-shrink-0" />
                              ) : selection === 'some' ? (
                                <MinusSquare className="w-4 h-4 text-[#356B43] flex-shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-[#5B655D] flex-shrink-0" />
                              )}
                              <p className={`text-sm ${selection === 'none' ? 'font-medium text-[#254431]' : 'font-bold text-[#356B43]'}`}>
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
                                    onClick={() => toggleQuestion(item.id)}
                                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-left transition-all }`}
                                  >
                                    {selected ? (
                                      <CheckSquare className="w-4 h-4 text-[#356B43] flex-shrink-0" />
                                    ) : (
                                      <Square className="w-4 h-4 text-[#5B655D] flex-shrink-0" />
                                    )}
                                    <p className={`text-sm ${selected ? 'font-bold text-[#356B43]' : 'text-[#5B655D]'}`}>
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
        <div className="border-t-2 border-[#E4EBE4] px-6 py-4 flex-shrink-0">
          {error && (
            <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-[#FEE2E2] rounded-xl">
              <AlertCircle className="w-4 h-4 text-[#B91C1C] flex-shrink-0" />
              <p className="text-sm text-[#B91C1C]">{error}</p>
            </div>
          )}
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#5B655D]">
              {mode === 'single'
                ? '1 inspection'
                : mode === 'multi-site'
                  ? `${selectedSiteNames.length} site${selectedSiteNames.length !== 1 ? 's' : ''} selected`
                  : `${previewCount} inspection${previewCount !== 1 ? 's' : ''}`}
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                disabled={loading}
                className="px-5 py-2.5 rounded-xl border-2 border-[#E4EBE4] text-[#5B655D] hover:bg-[#F7F2EA] font-medium transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleExport}
                disabled={loading || (mode === 'site' && previewCount === 0) || (mode === 'multi-site' && selectedSiteNames.length === 0) || dateRangeInvalid || noQuestionsSelected}
                className="px-6 py-2.5 bg-gradient-to-r from-[#356B43] to-[#254431] text-white rounded-xl font-semibold hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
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
        </div>

      </div>
    </div>
  );
}
