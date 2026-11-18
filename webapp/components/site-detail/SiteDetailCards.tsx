'use client';

import type { ReactNode } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  EyeOff,
  FileText,
  ImageIcon,
  TrendingUp,
} from 'lucide-react';
import type { FormResponse } from '@/utils/supabase/reports';
import { formatDate, isIsoDate } from '@/lib/dates';
import SubmittedBy from '@/app/detail/[namesite]/SubmittedBy';
import {
  getInspectionDate,
  groupAnswersBySection,
  normalizeScore,
  type InspectionViewMode,
} from './siteDetailHelpers';

export function HiddenAnswerBadge() {
  return (
    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
      <EyeOff className="h-3 w-3" />
      Answer Hidden
    </span>
  );
}

export function SectionDivider({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 my-3">
      <div className="h-px flex-1 bg-border-soft" />
      <span className="text-xs font-bold text-brand-primary uppercase tracking-widest px-2">
        {title}
      </span>
      <div className="h-px flex-1 bg-border-soft" />
    </div>
  );
}

export function SiteStatsCards({
  reportCount,
  average,
  condition,
  inactiveCount,
  id,
  className = 'grid md:grid-cols-3 gap-4',
}: {
  reportCount: number;
  average: number | null;
  condition: string;
  inactiveCount?: number;
  id?: string;
  className?: string;
}) {
  return (
    <div id={id} className={className}>
      <div className="bg-white rounded-xl p-4 border-2 border-border-soft shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <ClipboardList className="w-5 h-5 text-brand-primary" />
          <div className="text-xs text-text-muted font-medium uppercase tracking-wide">Total Reports</div>
        </div>
  <div className="text-2xl sm:text-3xl font-bold text-brand-deep">{reportCount}</div>
  <p className="mt-1 text-xs text-text-muted">Active reports for this site</p>
        {inactiveCount ? (
          <div className="text-xs text-text-muted mt-1">{inactiveCount} inactive</div>
        ) : null}
      </div>

      <div className="bg-white rounded-xl p-4 border-2 border-border-soft shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Award className="w-5 h-5 text-brand-primary" />
          <div className="text-xs text-text-muted font-medium uppercase tracking-wide">Avg. Score</div>
        </div>
        <div className="text-2xl sm:text-3xl font-bold text-brand-deep">
          {average !== null ? average.toFixed(1) : 'N/A'}
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 border-2 border-border-soft shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="w-5 h-5 text-brand-primary" />
          <div className="text-xs text-text-muted font-medium uppercase tracking-wide">Condition</div>
        </div>
        <div className="text-2xl sm:text-3xl font-bold text-brand-deep">{condition}</div>
      </div>
    </div>
  );
}

export function NaturalnessScoreCard({
  average,
  description,
  paddingClassName = 'p-8',
}: {
  average: number;
  description: string;
  paddingClassName?: string;
}) {
  const gradientPosition = ((average - 1) / 3) * 100;

  return (
    <div className={`bg-white rounded-2xl ${paddingClassName} border-2 border-border-soft shadow-sm`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-brand-deep mb-1">Naturalness Score</h2>
          <p className="text-text-muted">{description}</p>
        </div>
        <div className="text-3xl sm:text-5xl font-bold text-brand-primary">{average.toFixed(1)}</div>
      </div>
      <div className="relative mb-4">
        <div className="h-8 rounded-full overflow-hidden bg-gradient-to-r from-error via-accent-gold via-naturalness-good to-success shadow-inner"></div>
        <div
          className="absolute top-0 transition-all duration-500"
          style={{ left: `${gradientPosition}%`, transform: 'translateX(-50%)' }}
        >
          <div className="flex flex-col items-center">
            <div className="w-1 h-8 bg-brand-deep rounded-full shadow-lg"></div>
            <div className="w-4 h-4 bg-brand-deep rounded-full shadow-lg -mt-2 border-4 border-white"></div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:flex sm:justify-between gap-2 text-xs sm:text-sm font-medium text-text-muted px-1">
        <span>1.0 Poor</span>
        <span>2.0 Fair</span>
        <span>3.0 Good</span>
        <span>4.0 Excellent</span>
      </div>
    </div>
  );
}

const TAB_BASE_CLASS =
  'flex-1 flex items-center justify-center gap-2 px-4 py-4 rounded-2xl font-semibold transition-all border-2';
const TAB_ACTIVE_CLASS = 'choice-selected shadow-md';
const TAB_INACTIVE_CLASS =
  'bg-white text-text-muted hover:bg-page-cream border-border-soft';

export function SiteViewToggle({
  viewMode,
  onChange,
  id,
  className,
  dateTabClassName = TAB_BASE_CLASS,
}: {
  viewMode: InspectionViewMode;
  onChange: (mode: InspectionViewMode) => void;
  id?: string;
  className?: string;
  dateTabClassName?: string;
}) {
  return (
    <div id={id} className={className}>
      <button
        type="button"
        onClick={() => onChange('by-date')}
        aria-pressed={viewMode === 'by-date'}
        className={`${dateTabClassName} ${viewMode === 'by-date' ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS}`}
      >
        <Calendar className="w-5 h-5" />
        View by Date
      </button>

      <button
        type="button"
        onClick={() => onChange('by-question')}
        aria-pressed={viewMode === 'by-question'}
        className={`${TAB_BASE_CLASS} ${viewMode === 'by-question' ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS}`}
      >
        <FileText className="w-5 h-5" />
        Compare by Question
      </button>

      <button
        type="button"
        onClick={() => onChange('image-gallery')}
        aria-pressed={viewMode === 'image-gallery'}
        className={`${TAB_BASE_CLASS} ${viewMode === 'image-gallery' ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS}`}
      >
        <ImageIcon className="w-5 h-5" />
        Image Gallery
      </button>
    </div>
  );
}

export function InspectionReportCard({
  response,
  expanded,
  onToggle,
  missingDateLabel,
  date = getInspectionDate(response),
  domId,
  expandTestId,
  inactive = false,
  qualityScore,
  summaryExtra,
  actions,
  children,
}: {
  response: FormResponse;
  expanded: boolean;
  onToggle: () => void;
  missingDateLabel: string;
  date?: string | null;
  domId?: string;
  expandTestId?: string;
  inactive?: boolean;
  qualityScore?: number;
  summaryExtra?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div
      id={domId}
      className={`bg-white rounded-2xl border-2 overflow-hidden shadow-sm hover:shadow-md transition-all ${
        inactive ? 'border-accent-gold opacity-70' : 'border-border-soft'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center">
        <button
          onClick={onToggle}
          className="flex-1 flex items-center justify-between p-4 sm:p-6 sm:pr-4 text-left hover:bg-page-cream transition-colors"
          data-testid={expandTestId}
        >
          <div className="flex items-start sm:items-center gap-3 sm:gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${inactive ? 'bg-warning-surface' : 'bg-border-soft'}`}>
              <FileText className={`w-6 h-6 ${inactive ? 'text-warning-ink' : 'text-brand-primary'}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-brand-deep leading-snug">
                  {formatDate(date, 'long', { missingLabel: missingDateLabel })}
                </h3>
                {summaryExtra}
                {qualityScore !== undefined && qualityScore < 80 && (
                  <div title={`Data quality: ${qualityScore}%`}>
                    <AlertTriangle className="w-4 h-4 text-accent-gold" />
                  </div>
                )}
              </div>
              <p className="text-sm text-text-muted">
                Score: {normalizeScore(response.naturalness_score)}
                {response.naturalness_hidden && <HiddenAnswerBadge />}
              </p>
            </div>
          </div>
          {expanded ? (
            <ChevronUp className="w-6 h-6 text-text-muted" />
          ) : (
            <ChevronDown className="w-6 h-6 text-text-muted" />
          )}
        </button>

        {actions}
      </div>

      {expanded && children}
    </div>
  );
}

export function ReportDetails({
  response,
  showSubmittedBy = false,
  hideEmptyAnswers = false,
  children,
}: {
  response: FormResponse;
  showSubmittedBy?: boolean;
  hideEmptyAnswers?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="px-4 sm:px-6 pb-4 sm:pb-6 space-y-4 border-t-2 border-border-soft pt-4">
      {showSubmittedBy && <SubmittedBy userId={response.user_id} />}
      {response.steward && (
        <div>
          <p className="text-sm font-semibold text-text-muted mb-1">Steward</p>
          <p className="text-text-primary">
            {response.steward}
            {response.steward_hidden && <HiddenAnswerBadge />}
          </p>
        </div>
      )}
      {response.naturalness_details && (
        <div>
          <p className="text-sm font-semibold text-text-muted mb-1">Naturalness Details</p>
          <p className="text-text-primary">
            {response.naturalness_details}
            {response.naturalness_details_hidden && <HiddenAnswerBadge />}
          </p>
        </div>
      )}
      {response.answers.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-text-muted mb-2">Observations</p>
          <div className="space-y-1">
            {groupAnswersBySection(response.answers).map((section, sectionIndex) => {
              const answers = hideEmptyAnswers
                ? section.answers.filter((answer) => answer.obs_value || answer.obs_comm)
                : section.answers;

              return (
                <div key={sectionIndex}>
                  {section.sectionTitle && (
                    <SectionDivider title={'SECTION: ' + section.sectionTitle} />
                  )}
                  <div className="space-y-2">
                    {answers.map((answer, answerIndex) => (
                      <div key={answerIndex} className="bg-page-cream rounded-lg p-3">
                        <span className="font-semibold text-brand-primary">{answer.question_text}:</span>{' '}
                        {answer.obs_value && (
                          <span className="text-text-primary">
                            {isIsoDate(answer.obs_value) ? formatDate(answer.obs_value) : answer.obs_value}
                          </span>
                        )}
                        {answer.obs_comm && (
                          <span className="text-text-primary">
                            {answer.obs_value ? ` (Other: ${answer.obs_comm})` : answer.obs_comm}
                          </span>
                        )}
                        {answer.is_hidden && <HiddenAnswerBadge />}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
