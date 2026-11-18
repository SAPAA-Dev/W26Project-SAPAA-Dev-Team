'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { formatDate } from '@/lib/dates';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  ImageIcon,
  Loader2,
  MapPin,
  Maximize2,
  Search,
  X,
} from 'lucide-react';
import type { FormResponse } from '@/utils/supabase/reports';
import {
  buildQuestionComparisons,
  groupQuestionsBySection,
  type GalleryItem,
} from './siteDetailHelpers';
import { HiddenAnswerBadge, SectionDivider } from './SiteDetailCards';

export function QuestionComparisonView({
  inspections,
  expandedQuestions,
  onToggleQuestion,
  missingDateLabel = 'N/A',
}: {
  inspections: FormResponse[];
  expandedQuestions: Set<string>;
  onToggleQuestion: (questionId: string) => void;
  missingDateLabel?: string;
}) {
  const questionComparisons = useMemo(
    () => buildQuestionComparisons(inspections, missingDateLabel),
    [inspections, missingDateLabel]
  );
  const sections = useMemo(() => groupQuestionsBySection(questionComparisons), [questionComparisons]);

  return (
    <div className="space-y-4">
      <h2 className="text-lg sm:text-xl font-bold text-brand-deep flex items-center gap-2">
        <FileText className="w-6 h-6 text-brand-primary" />
        Question Comparison ({questionComparisons.length} questions)
      </h2>

      {sections.map((section, sectionIndex) => (
        <div key={sectionIndex} className="space-y-3">
          {section.sectionTitle && (
            <SectionDivider title={'SECTION: ' + section.sectionTitle} />
          )}

          {section.questions.map((comparison) => {
            const isExpanded = expandedQuestions.has(comparison.questionId);

            return (
              <div key={comparison.questionId} className="bg-white rounded-2xl border-2 border-border-soft overflow-hidden shadow-sm hover:shadow-md transition-all">
                <button
                  onClick={() => onToggleQuestion(comparison.questionId)}
                  className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-page-cream transition-colors"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-12 h-12 bg-border-soft rounded-xl flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-bold text-brand-primary">{comparison.questionId}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-text-primary font-medium break-words leading-snug">{comparison.questionText}</p>
                      <p className="text-sm text-text-muted mt-1">{comparison.answers.length} response{comparison.answers.length !== 1 ? 's' : ''} across inspections</p>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-6 h-6 text-text-muted flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-6 h-6 text-text-muted flex-shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="px-4 sm:px-6 pb-4 sm:pb-6 space-y-3 border-t-2 border-border-soft pt-4">
                    {comparison.answers.map((answer, answerIndex) => (
                      <div key={`${answer.inspectionId}-${answerIndex}`} className="bg-page-cream rounded-lg p-4">
                        <div className="flex items-start sm:items-center gap-2 mb-2">
                          <Calendar className="w-4 h-4 text-text-muted flex-shrink-0 mt-0.5 sm:mt-0" />
                          <span className="text-sm font-semibold text-brand-primary">{answer.displayDate}</span>
                        </div>
                        <p className="text-text-primary">
                          {answer.answer}
                          {answer.isHidden && <HiddenAnswerBadge />}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function SiteImageGallery({
  items,
  siteName,
  loading,
  variant = 'steward',
  searchQuery: controlledSearchQuery,
  onSearchQueryChange,
  renderLightboxBeforeLink,
  renderLightboxActions,
}: {
  items: GalleryItem[];
  siteName: string;
  loading: boolean;
  variant?: 'steward' | 'admin';
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  renderLightboxBeforeLink?: (item: GalleryItem) => ReactNode;
  renderLightboxActions?: (item: GalleryItem, close: () => void) => ReactNode;
}) {
  const [internalSearchQuery, setInternalSearchQuery] = useState('');
  const [selectedImage, setSelectedImage] = useState<GalleryItem | null>(null);

  const searchQuery = controlledSearchQuery ?? internalSearchQuery;
  const updateSearchQuery = onSearchQueryChange ?? setInternalSearchQuery;

  useEffect(() => {
    if (selectedImage) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }

    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [selectedImage]);

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items;

    const lowerQuery = searchQuery.toLowerCase();

    return items.filter((item) => {
      return (
        (item.site_name || siteName || '').toLowerCase().includes(lowerQuery) ||
        (item.caption || '').toLowerCase().includes(lowerQuery) ||
        (item.photographer || '').toLowerCase().includes(lowerQuery) ||
        (item.identifier || '').toLowerCase().includes(lowerQuery) ||
        (item.filename || '').toLowerCase().includes(lowerQuery) ||
        (item.storage_key || '').toLowerCase().includes(lowerQuery)
      );
    });
  }, [items, searchQuery, siteName]);

  const searchWrapperClassName = variant === 'admin' ? 'mb-6' : 'mb-4 sm:mb-6';
  const searchInputClassName =
    variant === 'admin'
      ? 'block w-full pl-10 pr-10 py-2.5 border-2 border-border-soft rounded-xl bg-white text-sm placeholder-text-muted focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary shadow-sm transition-all'
      : 'block w-full pl-10 pr-10 py-3 sm:py-2.5 border-2 border-border-soft rounded-xl bg-white text-sm sm:text-base placeholder-text-muted focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary shadow-sm transition-all';
  const filteredEmptyClassName =
    variant === 'admin'
      ? 'text-center py-20 bg-white rounded-2xl border-2 border-dashed border-border-soft'
      : 'text-center py-16 sm:py-20 px-4 bg-white rounded-2xl border-2 border-dashed border-border-soft';

  return (
    <div className="space-y-4">
      <h2 className="text-lg sm:text-xl font-bold text-brand-deep flex items-center gap-2">
        <ImageIcon className="w-6 h-6 text-brand-primary" />
        Image Gallery ({items.length} images)
      </h2>

      <div className={searchWrapperClassName}>
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-text-muted" />
          </div>
          <input
            type="text"
            placeholder="Filter by site, caption, photographer, identifier..."
            value={searchQuery}
            onChange={(event) => updateSearchQuery(event.target.value)}
            className={searchInputClassName}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => updateSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              <X className="h-4 w-4 text-text-muted hover:text-red-500 transition-colors" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-brand-primary" />
          <p className="text-text-muted">Loading gallery...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-border-soft p-6 sm:p-8 text-center text-text-muted">
          No images found for this site.
        </div>
      ) : filteredItems.length === 0 ? (
        <div className={filteredEmptyClassName}>
          <div className="bg-page-cream w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="text-text-muted" size={32} />
          </div>
          <p className="text-brand-deep font-semibold text-lg">
            No matching images found.
          </p>
          <p className="text-text-muted mt-1">Try adjusting your search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {filteredItems.map((item) => (
            <div
              key={`${item.kind ?? (item.response_id ? 'insp' : 'home')}-${item.id}`}
              className="bg-white rounded-2xl border-2 border-border-soft shadow-sm overflow-hidden hover:shadow-lg transition-all"
            >
              <button
                type="button"
                onClick={() => setSelectedImage(item)}
                className="group relative block w-full h-56 sm:h-64 bg-page-cream overflow-hidden"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- S3 presigned URL, not served via next/image */}
                <img
                  src={item.imageUrl}
                  alt={item.identifier || item.filename || 'Inspection image'}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 rounded-full p-3 shadow-md">
                    <Maximize2 className="w-5 h-5 text-brand-deep" />
                  </div>
                </div>
              </button>

              <div className="p-4 sm:p-5 space-y-3">
                {item.is_hidden && <HiddenAnswerBadge />}
                <div className="text-sm text-text-muted flex items-start sm:items-center gap-2">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                  <span>{item.site_name || siteName || 'Unknown site'}</span>
                </div>

                <div className="text-sm text-text-muted flex items-start gap-2">
                  <ImageIcon className="w-4 h-4 mt-0.5" />
                  <div>
                    <p className="font-semibold text-brand-deep break-words leading-snug">
                      {item.identifier || 'No identifier'}
                    </p>
                  </div>
                </div>

                <div className="text-sm text-text-muted flex items-start gap-2">
                  <Calendar className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-text-muted mt-0.5">
                      {formatDate(item.date)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-8"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="relative w-full max-w-6xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close image"
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 z-10 bg-white/90 hover:bg-white text-brand-deep rounded-full p-2 shadow-md"
            >
              <X aria-hidden="true" className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] flex-1 min-h-0">
              <div className="bg-black flex items-center justify-center min-h-[220px] sm:min-h-[300px] lg:min-h-0 max-h-[40vh] sm:max-h-[50vh] lg:max-h-none overflow-auto">
                {/* eslint-disable-next-line @next/next/no-img-element -- S3 presigned URL, not served via next/image */}
                <img
                  src={selectedImage.imageUrl}
                  alt={selectedImage.identifier || selectedImage.filename || 'Inspection image'}
                  className="max-w-full max-h-[40vh] sm:max-h-[50vh] lg:max-h-[85vh] object-contain"
                />
              </div>

              <div className="min-w-0 min-h-0 p-4 sm:p-6 bg-white space-y-4 sm:space-y-5 border-t lg:border-t-0 lg:border-l border-border-soft overflow-y-auto">
                {selectedImage.is_hidden && <HiddenAnswerBadge />}
                <div>
                  <p className="text-xs uppercase tracking-wide text-text-muted mb-1">Site</p>
                  <p className="text-base sm:text-lg font-semibold text-brand-deep break-words">
                    {selectedImage.site_name || siteName || 'Unknown site'}
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-text-muted mb-1">Caption</p>
                  <p className="text-base font-medium text-brand-deep">
                    {selectedImage.caption || 'No caption'}
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-text-muted mb-1">Identifier</p>
                  <p className="text-sm text-text-gray leading-6 break-words">
                    {selectedImage.identifier || 'No identifier'}
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-text-muted mb-1">Date</p>
                  <p className="text-sm text-text-gray leading-6 break-words">
                    {formatDate(selectedImage.date, 'long')}
                  </p>
                </div>

                {selectedImage.photographer && (
                  <div>
                    <p className="text-xs uppercase tracking-wide text-text-muted mb-1">Photographer</p>
                    <p className="text-sm text-text-gray">
                      {selectedImage.photographer}
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-xs uppercase tracking-wide text-text-muted mb-1">Filename</p>
                  <p className="text-sm text-text-gray break-all">{selectedImage.filename}</p>
                </div>

                {renderLightboxBeforeLink?.(selectedImage)}

                <div className="pt-2">
                  <a
                    href={selectedImage.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center rounded-xl bg-brand-deep text-white px-4 py-2.5 font-medium hover:bg-brand-primary transition-colors"
                  >
                    Open full image in new tab
                  </a>
                </div>

                {renderLightboxActions?.(selectedImage, () => setSelectedImage(null))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
