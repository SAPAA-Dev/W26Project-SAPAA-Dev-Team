"use client";

import React from "react";
import type { ResponseValue } from "./MainContent";

interface Question {
  id: number;
  text: string | null;
  question_type: string;
  section: number;
  answers: unknown[];
}

interface StickyFooterProps {
  questions?: Question[];
  responses?: Record<number, ResponseValue>;
  onSubmit?: () => void;
  onPreviousSection?: () => void;
  onNextSection?: () => void;
  submitLabel?: string;
  isSubmitting?: boolean;
  saveError?: string | null;
  isSubmitEnabled?: boolean;
  canGoPrevious?: boolean;
  canGoNext?: boolean;
}

export default function StickyFooter({ 
  questions = [], 
  responses = {},
  onSubmit,
  onPreviousSection,
  onNextSection,
  submitLabel,
  isSubmitting = false,
  saveError,
  isSubmitEnabled = true,
  canGoPrevious = false,
  canGoNext = false,
}: StickyFooterProps) {
  const totalQuestions = questions.length;

  const answeredCount = Object.keys(responses).filter(key => {
    const value = responses[Number(key)];
    if (value === null || value === undefined || value === '') return false;
    if (Array.isArray(value) && value.length === 0) return false;
    if (value === false) return false;
    return true;
  }).length;

  const progressPercentage = totalQuestions > 0 
    ? (answeredCount / totalQuestions) * 100 
    : 0;

  const canSubmit = questions.length > 0 && !isSubmitting && isSubmitEnabled;
  const showSectionNavigation =
    Boolean(onPreviousSection) ||
    Boolean(onNextSection) ||
    canGoPrevious ||
    canGoNext;

  return (
    <footer className="sticky bottom-0 bg-white border-t-2 border-border-soft p-4 md:px-8 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] z-50">
      {saveError && <p role="alert" className="mx-auto mb-3 max-w-7xl rounded-xl bg-error-surface px-3 py-2 text-sm text-error">{saveError}</p>}
      <div className="max-w-7xl mx-auto flex flex-col gap-4 lg:flex-row lg:items-end">
        {showSectionNavigation && (
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto lg:flex-shrink-0">
            <button
              type="button"
              disabled={!canGoPrevious}
              onClick={onPreviousSection}
              className="w-full sm:flex-1 lg:flex-initial lg:min-w-[10rem] px-5 py-3 border-2 border-border-soft text-brand-deep font-bold rounded-xl transition-colors hover:bg-border-soft disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled-surface-soft disabled:text-disabled-ink-soft"
            >
              ← Previous
            </button>
            <button
              type="button"
              disabled={!canGoNext}
              onClick={onNextSection}
              className="w-full sm:flex-1 lg:flex-initial lg:min-w-[10rem] px-5 py-3 font-bold rounded-xl transition-colors bg-brand-primary text-white hover:bg-brand-deep disabled:cursor-not-allowed disabled:bg-disabled-surface disabled:text-disabled-ink"
            >
              Next →
            </button>
          </div>
        )}

        <div className="w-full min-w-0 lg:flex-1">
          <div className="flex justify-between mb-2">
            <span className="text-sm font-bold text-brand-deep">Overall Progress</span>
            <span className="text-sm font-medium text-text-muted">
              {answeredCount} / {totalQuestions} answered
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Overall Progress"
            aria-valuenow={Math.min(100, Math.round(progressPercentage))}
            className="h-3 w-full bg-page-cream rounded-full overflow-hidden border border-border-soft"
          >
            <div
              className="h-full bg-brand-primary transition-all duration-500"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
        <button 
          disabled={!canSubmit}
          onClick={onSubmit}
          className="primary-action w-full sm:w-auto sm:min-w-[13rem] px-8 shadow-lg disabled:shadow-none lg:flex-shrink-0"
          title={!isSubmitEnabled ? "Navigate to the last section to submit." : undefined}
        >
          {isSubmitting ? "Submitting..." : (submitLabel ?? "Review & Submit")}
        </button>
      </div>
    </footer>
  );
}
