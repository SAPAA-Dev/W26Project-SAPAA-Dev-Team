"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { EyeOff, Image as ImageIcon, Loader2, Lock } from "lucide-react";
import { getQuestionsOnline } from '@/utils/supabase/forms';
import { edmontonToday } from '@/lib/dates';
import MarkdownText from "@/components/MarkdownText";

interface Question {
  id: number;
  title: string | null;
  text: string | null;
  question_type: string;
  section: number;
  answers: (string | { text: string })[];
  formorder?: number | null;
  sectionTitle?: string | null;
  sectionDescription?: string | null;
  sectionHeader?: string | null;
  is_required?: boolean | null;
  autofill_key?: string | null;
}

interface MainContentProps {
  editing?: boolean;
  showValidation?: boolean;
  responses: Record<number, ResponseValue>;
  onResponsesChange: (responses: Record<number, ResponseValue>) => void;
  onSectionStateChange?: (state: {
    activeSection: number | null;
    lastSection: number | null;
    isOnLastSection: boolean;
    canGoPrevious: boolean;
    canGoNext: boolean;
    goToPreviousSection: () => void;
    goToNextSection: () => void;
  }) => void;
  siteName?: string;
  currentUser?: {
    email?: string;
    role?: string;
    name?: string;
    avatar?: string;
    phone?: string;
  } | null;
  // Pre-existing images already uploaded to AWS (edit mode only).
  // Keyed by question_id. These are display-only and cannot be removed.
  existingAttachments?: ExistingAttachment[];
  onExistingAttachmentsChange?: (attachments: ExistingAttachment[]) => void;
  // Section saved in the draft, applied on the first render of the section list.
  restoredActiveSection?: number | null;
  hiddenQuestionIds?: Set<number>;
  onHiddenQuestionIdsChange?: (questionIds: Set<number>) => void;
}

// An image already persisted in AWS + attachments
export interface ExistingAttachment {
  id: number;           // attachments.id - used for metadata updates
  question_id: number;
  storage_key: string;
  filename: string | null;
  content_type: string | null;
  file_size_bytes: number | null;
  caption: string | null;
  identifier: string | null;
  /** Presigned URL injected by the edit page before passing down */
  previewUrl: string;
}

// A locally-selected image that has not yet been uploaded to AWS
export interface LocalImage {
  id: string;           // crypto.randomUUID() - client-only
  file: File;
  caption: string;
  identifier: string;
  photographer: string;
  date: string;
  previewUrl: string;
}

// One answer in the responses map: text/option/date/site answers, select-all
// choices, the agreement checkbox, or locally-picked images.
export type ResponseValue = string | string[] | boolean | LocalImage[];

export default function MainContent({
  editing = false,
  showValidation = false,
  responses,
  onResponsesChange,
  onSectionStateChange,
  siteName,
  currentUser,
  existingAttachments = [],
  restoredActiveSection = null,
  hiddenQuestionIds = new Set<number>(),
  onHiddenQuestionIdsChange,
}: MainContentProps) {
  const [activeSection, setActiveSection] = useState<number | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggingImageQuestionId, setDraggingImageQuestionId] = useState<number | null>(null);
  const hasAutofilled = useRef(false);
  const hasInitializedSection = useRef(false);
  const goToPreviousSectionRef = useRef<() => void>(() => {});
  const goToNextSectionRef = useRef<() => void>(() => {});

  const today = edmontonToday();

  useEffect(() => {
    async function fetchQuestions() {
      try {
        setLoading(true);
        const data = await getQuestionsOnline();
        setQuestions(data || []);
      } catch (error) {
        console.error('Error fetching questions:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchQuestions();
  }, []);

  // Cleanup object URLs on unmount to prevent memory leaks (ChatGPT suggestion)
  useEffect(() => {
    return () => {
      Object.values(responses).forEach((value) => {
        if (Array.isArray(value)) {
          // Only image answers hold objects; string items have no previewUrl.
          (value as LocalImage[]).forEach((item) => {
            if (item?.previewUrl && item?.file) {
              // Only revoke locally-created object URLs (local images have a `file` prop)
              URL.revokeObjectURL(item.previewUrl);
            }
          });
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- unmount-only cleanup; adding responses would revoke live preview URLs on every answer change
  }, []);

  // Autofill known fields (name, email, etc.) on first load
  useEffect(() => {
    if (editing || questions.length === 0 || hasAutofilled.current) return;

    const autofilled: Record<number, ResponseValue> = {};
    const autofillValues: Record<string, string | undefined> = {
      user_email: currentUser?.email,
      user_name: currentUser?.name,
      user_phone: currentUser?.phone,
      visit_date: today,
      site_name: siteName,
      
    };

    questions.forEach((question) => {
      const key = question.autofill_key;
      if (!key) return;
      const value = autofillValues[key];
      if (value) autofilled[question.id] = value;
    });

    if (Object.keys(autofilled).length > 0) {
      const merged = { ...autofilled, ...responses };
      onResponsesChange(merged);
    }

    hasAutofilled.current = true;
  }, [editing, questions, responses, currentUser?.email, currentUser?.name, currentUser?.phone, onResponsesChange, siteName, today]);

  // ── Section / question organisation ────────────────────────────────────────
  const questionsBySection = questions.reduce((acc, question) => {
    if (!acc[question.section - 2]) acc[question.section - 2] = [];
    acc[question.section - 2].push(question);
    return acc;
  }, {} as Record<number, Question[]>);

  Object.keys(questionsBySection).forEach((sectionKey) => {
    questionsBySection[Number(sectionKey)].sort((a, b) => {
      const orderA = a.formorder ?? Infinity;
      const orderB = b.formorder ?? Infinity;
      return orderA - orderB;
    });
  });

  const sectionMetadata: Record<number, { title: string; description: string; header: string }> = {};
  Object.keys(questionsBySection).forEach((sectionKey) => {
    const sectionNum = Number(sectionKey);
    const firstQuestion = questionsBySection[sectionNum]?.[0];
    sectionMetadata[sectionNum] = {
      title: firstQuestion?.sectionTitle ?? `Section ${sectionNum}`,
      description: firstQuestion?.sectionDescription ?? '',
      header: firstQuestion?.sectionHeader ?? `Section ${sectionNum}`,
    };
  });

  const sections = Object.keys(questionsBySection).map(Number).sort((a, b) => a - b);
  const currentSection = activeSection ?? sections[0] ?? null;
  const lastSection = sections.length > 0 ? sections[sections.length - 1] : null;
  const currentSectionIndex = currentSection === null ? -1 : sections.indexOf(currentSection);
  const canGoPrevious = currentSectionIndex > 0;
  const canGoNext = currentSectionIndex >= 0 && currentSectionIndex < sections.length - 1;

  useEffect(() => {
    if (sections.length === 0 || activeSection !== null) return;

    if (restoredActiveSection !== null && sections.includes(restoredActiveSection)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- picks the initial section once questions load; deriving it in render would change when activeSection is set
      setActiveSection(restoredActiveSection);
      return;
    }

    setActiveSection(sections[0]);
  }, [activeSection, restoredActiveSection, sections]);

  // eslint-disable-next-line react-hooks/refs -- keeps the stable goToPreviousSection callback pointing at the latest section state
  goToPreviousSectionRef.current = () => {
    if (!canGoPrevious) return;
    setActiveSection(sections[currentSectionIndex - 1]);
  };

  // eslint-disable-next-line react-hooks/refs -- keeps the stable goToNextSection callback pointing at the latest section state
  goToNextSectionRef.current = () => {
    if (!canGoNext) return;
    setActiveSection(sections[currentSectionIndex + 1]);
  };

  const goToPreviousSection = useCallback(() => {
    goToPreviousSectionRef.current();
  }, []);

  const goToNextSection = useCallback(() => {
    goToNextSectionRef.current();
  }, []);

  useEffect(() => {
    onSectionStateChange?.({
      activeSection: currentSection,
      lastSection,
      isOnLastSection:
        currentSection !== null && lastSection !== null && currentSection === lastSection,
      canGoPrevious,
      canGoNext,
      goToPreviousSection,
      goToNextSection,
    });
  }, [
    canGoNext,
    canGoPrevious,
    currentSection,
    goToNextSection,
    goToPreviousSection,
    lastSection,
    onSectionStateChange,
  ]);

  useEffect(() => {
    if (currentSection === null) return;

    if (!hasInitializedSection.current) {
      hasInitializedSection.current = true;
      return;
    }

    try {
      window.scrollTo?.({
        top: 0,
        behavior: 'smooth',
      });
    } catch {
      // Some test environments do not implement window.scrollTo.
    }
  }, [currentSection]);

  const currentQuestions = questionsBySection[currentSection ?? 1] || [];

  const handleResponse = (questionId: number, value: ResponseValue) => {
    onResponsesChange({ ...responses, [questionId]: value });
  };

  const setAnswerHidden = (questionId: number, hidden: boolean) => {
    const next = new Set(hiddenQuestionIds);
    if (hidden) next.add(questionId);
    else next.delete(questionId);
    onHiddenQuestionIdsChange?.(next);
  };

  // ── Existing-attachment helpers ─────────────────────────────────────────────
  const existingForQuestion = (questionId: number): ExistingAttachment[] =>
    existingAttachments.filter((a) => a.question_id === questionId);

  // ── Render ──────────────────────────────────────────────────────────────────
  const renderQuestionInput = (question: Question) => {
    const response = responses[question.id];
    const questionType = question.question_type.trim();

    switch (questionType) {
      case 'option':
        return (
          <div className="space-y-2">
            {(question.answers ?? []).map((answer, index) => {
              const answerText =
                typeof answer === 'object' && answer !== null
                  ? (answer as { text: string }).text
                  : String(answer);
              return (
                <label
                  key={index}
                  className="flex items-center gap-3 p-4 border-2 border-border-soft rounded-xl hover:border-brand-primary cursor-pointer transition-all group"
                >
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    value={answerText}
                    checked={response === answerText}
                    onChange={(e) => handleResponse(question.id, e.target.value)}
                    className="w-5 h-5 text-brand-primary focus:ring-brand-primary focus:ring-2"
                  />
                  <span className="text-brand-deep font-medium group-hover:text-brand-primary transition-colors">
                    {answerText}
                  </span>
                </label>
              );
            })}
            {response && (
              <button
                type="button"
                onClick={() => {
                  const newResponses = { ...responses };
                  delete (newResponses as Record<string, ResponseValue>)[`${question.id}_comm`];
                  delete newResponses[question.id];
                  onResponsesChange(newResponses);
                }}
                className="text-sm font-semibold text-text-muted hover:text-error transition-colors"
              >
                ✕ Clear selection
              </button>
            )}
          </div>
        );
      
        case 'selectall':
          return (
            <div className="space-y-2">
              {(question.answers ?? []).map((answer, index) => {
                const answerText =
                  typeof answer === 'object' && answer !== null
                    ? (answer as { text: string }).text
                    : String(answer);
                const selectedAnswers = Array.isArray(response) ? (response as string[]) : [];
                const isChecked = selectedAnswers.includes(answerText);
                return (
                  <label
                    key={index}
                    className="flex items-center gap-3 p-4 border-2 border-border-soft rounded-xl hover:border-brand-primary cursor-pointer transition-all group"
                  >
                    <input
                      type="checkbox"
                      value={answerText}
                      checked={isChecked}
                      onChange={(e) => {
                        const currentSelections = Array.isArray(response) ? [...(response as string[])] : [];
                        if (e.target.checked) {
                          handleResponse(question.id, [...currentSelections, answerText]);
                        } else {
                          // ── Single onResponsesChange call to avoid overwrite bug ──
                          const newSelections = currentSelections.filter((item) => item !== answerText);
                          const newResponses = { ...responses, [question.id]: newSelections };
                          if (answerText === 'Other') {
                            delete (newResponses as Record<string, ResponseValue>)[`${question.id}_comm`];
                          }
                          onResponsesChange(newResponses);
                        }
                      }}
                      className="w-5 h-5 rounded border-2 border-border-soft text-brand-primary focus:ring-brand-primary focus:ring-2"
                    />
                    <span className="text-brand-deep font-medium group-hover:text-brand-primary transition-colors">
                      {answerText}
                    </span>
                  </label>
                );
              })}
        
              {/* Other free-text - only when Other is checked */}
              {Array.isArray(response) && (response as string[]).includes('Other') && (
                <div className="ml-2 pl-4 border-l-2 border-brand-primary/30">
                  <label className="block text-sm font-semibold text-brand-deep mb-1">
                    Please specify &quot;Other&quot;:
                  </label>
                  <textarea
                    value={(responses as Record<string, string | undefined>)[`${question.id}_comm`] ?? ''}
                    onChange={(e) =>
                      onResponsesChange({ ...responses, [`${question.id}_comm`]: e.target.value })
                    }
                    placeholder='Describe what "Other" means here...'
                    rows={3}
                    className="w-full px-4 py-3 border-2 border-input-border-strong rounded-xl focus:border-brand-primary focus:outline-none transition-colors text-brand-deep font-medium resize-none placeholder:text-text-muted"
                  />
                </div>
              )}
        
              {response && Array.isArray(response) && response.length > 0 && (
                <div className="mt-3 p-3 bg-brand-primary/10 rounded-lg">
                  <p className="text-sm text-brand-primary font-semibold">
                    {response.length} option{response.length > 1 ? 's' : ''} selected
                  </p>
                </div>
              )}
            </div>
          );
          
      case 'text':
      case 'text\n':
        return (
          <textarea
            value={(response as string) || ''}
            onChange={(e) => handleResponse(question.id, e.target.value)}
            data-testid={`question-input-${question.id}`}
            placeholder="Enter your response here..."
            rows={4}
            className="w-full px-4 py-3 border-2 border-input-border-strong rounded-xl focus:border-brand-primary focus:outline-none transition-colors text-brand-deep font-medium resize-none placeholder:text-text-muted"
          />
        );

      case 'agreement':
        return (
          <div className="space-y-3">
            <label className="flex items-center gap-3 p-5 border-2 border-border-soft rounded-xl hover:border-brand-primary cursor-pointer transition-all bg-white">
              <input
                type="checkbox"
                checked={response === true}
                onChange={(e) => handleResponse(question.id, e.target.checked)}
                className="w-6 h-6 rounded border-2 border-border-soft text-brand-primary focus:ring-brand-primary focus:ring-2"
              />
              <span className="text-brand-deep font-semibold">I agree to the terms</span>
            </label>
          </div>
        );

      case 'site_select': {
        const isLockedSiteName = question.autofill_key === 'site_name';

        return (
          <div className="space-y-2">
            <div className="relative">
              <input
                type="text"
                value={(response as string) || ''}
                onChange={(e) => {
                  if (!isLockedSiteName) {
                    handleResponse(question.id, e.target.value);
                  }
                }}
                readOnly={isLockedSiteName}
                placeholder="Start typing to search for a protected area..."
                className={`w-full px-4 py-3 border-2 rounded-xl transition-colors font-medium placeholder:text-text-muted ${
                  isLockedSiteName
                    ? 'border-input-border-strong bg-page-cream text-text-muted'
                    : 'border-input-border-strong focus:border-brand-primary focus:outline-none text-brand-deep'
                }`}
              />

              {isLockedSiteName && (
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              )}
            </div>

            <p className="text-xs text-text-muted">
              {isLockedSiteName
                ? 'This site name is automatically filled and cannot be changed.'
                : 'Enter the name of the protected area you visited'}
      </p>
    </div>
  );
}

      case 'date':
        return (
          <div className="space-y-2">
            <input
              type="date"
              value={(response as string) || ''}
              max={today}
              onChange={(e) => handleResponse(question.id, e.target.value)}
              className="w-full px-4 py-3 border-2 border-input-border-strong rounded-xl focus:border-brand-primary focus:outline-none transition-colors text-brand-deep font-medium placeholder:text-text-muted"
            />
            <p className="text-xs text-text-muted">Enter the date you visited the site</p>
          </div>
        );

      case 'image': {
        // Local images: newly picked files, not yet uploaded - stored in responses[question.id]
        const localImages: LocalImage[] = Array.isArray(response) ? (response as LocalImage[]) : [];
        // Existing images: already in AWS - pulled from the existingAttachments prop
        const persistedImages: ExistingAttachment[] = existingForQuestion(question.id);

        const addFiles = (newFiles: File[]) => {
          const newImages: LocalImage[] = newFiles.map((file) => ({
            id: crypto.randomUUID(),
            file,
            caption: '',
            identifier: '',
            photographer: '',
            date: edmontonToday(),
            previewUrl: URL.createObjectURL(file),
          }));
          handleResponse(question.id, [...localImages, ...newImages]);
        };

        const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
          e.preventDefault();
          e.stopPropagation();
          setDraggingImageQuestionId(null);

          const droppedFiles = Array.from(e.dataTransfer.files || []).filter((file) =>
            file.type.startsWith("image/")
          );

          if (droppedFiles.length > 0) {
            addFiles(droppedFiles);
          }
        };

        const removeLocalImage = (imageId: string) => {
          const img = localImages.find((i) => i.id === imageId);
          if (img) URL.revokeObjectURL(img.previewUrl);
          handleResponse(question.id, localImages.filter((i) => i.id !== imageId));
        };

        const updateLocalField = (
          imageId: string,
          field: 'caption' | 'identifier' | 'photographer' | 'date',
          value: string
        ) => {
          handleResponse(
            question.id,
            localImages.map((img) => (img.id === imageId ? { ...img, [field]: value } : img))
          );
        };

        const totalCount = persistedImages.length + localImages.length;

        return (
          <div className="space-y-3">
            {/* Upload zone */}
            {/* Drop zone */}
            <div
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors bg-page-cream/30 ${
                draggingImageQuestionId === question.id
                  ? "border-brand-primary bg-green-50"
                  : "border-border-soft hover:border-brand-primary"
              }`}
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDraggingImageQuestionId(question.id);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDraggingImageQuestionId(question.id);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDraggingImageQuestionId(null);
              }}
              onDrop={handleDrop}>

              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const newFiles = Array.from(e.target.files || []);
                  if (newFiles.length > 0) addFiles(newFiles);
                  e.currentTarget.value = '';
                }}
                className="hidden"
                id={`image-upload-${question.id}`}
              />
              <label
                htmlFor={`image-upload-${question.id}`}
                className="cursor-pointer flex flex-col items-center gap-3"
              >
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm">
                  <ImageIcon className="w-8 h-8 text-brand-primary" />
                </div>
                <div>
                  <p className="text-brand-deep font-bold text-lg">
                    {draggingImageQuestionId === question.id
                      ? "Drop images here"
                      : "Click to upload images"}
                  </p>
                  <p className="text-sm text-text-muted mt-1">
                    PNG, JPG, WEBP up to 10MB each
                  </p>
                </div>
              </label>
            </div>

            {totalCount > 0 && (
              <div className="flex items-center gap-2 p-3 bg-brand-primary/10 rounded-lg">
                <ImageIcon className="w-5 h-5 text-brand-primary" />
                <span className="text-sm text-brand-primary font-semibold">
                  {totalCount} image{totalCount > 1 ? 's' : ''} total
                  {persistedImages.length > 0 && ` (${persistedImages.length} previously uploaded)`}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* ── Previously-uploaded images (non-removable) ── */}
              {persistedImages.map((image) => (
                <div
                  key={`existing-${image.id}`}
                  className="flex gap-3 p-3 bg-white border-2 border-brand-primary/40 rounded-xl"
                >
                  {/* Preview */}
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-page-cream flex-shrink-0 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element -- S3 presigned URL, not served via next/image */}
                    <img
                      src={image.previewUrl}
                      alt={image.filename ?? 'Uploaded image'}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Lock badge */}
                    <div className="flex items-center gap-1 mb-1">
                      <Lock className="w-3 h-3 text-text-muted" />
                      <span className="text-xs text-text-muted font-medium truncate">
                        {image.filename ?? 'Uploaded image'}
                      </span>
                    </div>

                    <div className="w-full px-3 py-2 border-2 border-border-soft rounded-lg bg-page-cream text-brand-deep text-sm">
                      {image.caption?.trim() || "No caption"}
                    </div>

                    <div className="w-full mt-1 px-3 py-2 border-2 border-border-soft rounded-lg bg-page-cream text-brand-deep text-sm min-h-[60px] break-words">
                      {image.identifier?.trim() || "No identifier"}
                    </div>

                    <p className="mt-1 text-xs text-text-muted italic flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Previously uploaded — cannot be removed or edited
                    </p>
                  </div>
                </div>
              ))}

              {/* ── Newly-selected local images (removable) ── */}
              {localImages.map((image) => (
                <div
                  key={image.id}
                  className="p-4 bg-white border-2 border-border-soft rounded-xl space-y-4"
                >
                  <div className="flex gap-3">
                    <div className="w-24 h-24 rounded-lg overflow-hidden bg-page-cream flex-shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local blob: object URL preview, not supported by next/image */}
                      <img
                        src={image.previewUrl}
                        alt={image.file.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-brand-deep truncate text-sm">
                        {image.file.name}
                      </p>
                      <p className="text-xs text-text-muted mt-1">
                        Site: {siteName || "Unknown site"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeLocalImage(image.id)}
                      className="text-sm font-semibold text-error hover:underline self-start"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-brand-deep mb-1">
                        Caption <span className="text-error">*</span>
                      </label>
                      <input
                        type="text"
                        value={image.caption ?? ''}
                        onChange={(e) => updateLocalField(image.id, 'caption', e.target.value)}
                        placeholder="Longer Description"
                        className="w-full px-3 py-2 border-2 border-input-border-strong rounded-lg focus:border-brand-primary focus:outline-none transition-colors text-brand-deep text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-brand-deep mb-1">
                        Identifier
                      </label>
                      <input
                        type="text"
                        value={image.identifier ?? ''}
                        maxLength={20}
                        onChange={(e) => updateLocalField(image.id, 'identifier', e.target.value)}
                        placeholder="Short Description"
                        className="w-full px-3 py-2 border-2 border-input-border-strong rounded-lg focus:border-brand-primary focus:outline-none transition-colors text-brand-deep text-sm"
                      />
                      <p className="mt-1 text-xs text-text-muted">
                        {(image.identifier ?? '').replace(/\s/g, '').length}/20 characters
                      </p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-brand-deep mb-1">
                      Photographer <span className="text-error">*</span>
                    </label>
                    <input
                      type="text"
                      value={image.photographer ?? ""}
                      maxLength={25}
                      onChange={(e) => updateLocalField(image.id, 'photographer', e.target.value)}
                      placeholder="Owner of digital file"
                      className="w-full px-3 py-2 border-2 border-input-border-strong rounded-lg focus:border-brand-primary focus:outline-none transition-colors text-brand-deep text-sm"
                    />
                    <p className="mt-1 text-xs text-text-muted">
                      {(image.photographer ?? "").replace(/\s/g, '').length}/25 characters
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-brand-deep mb-1">
                      Date <span className="text-error">*</span>
                    </label>
                    <input
                      type="date"
                      value={image.date ?? ''}
                      max = {today}
                      onChange={(e) => updateLocalField(image.id, 'date', e.target.value)}
                      className="w-full px-3 py-2 border-2 border-input-border-strong rounded-lg focus:border-brand-primary focus:outline-none transition-colors text-brand-deep text-sm"
                    />
                    <p className="text-xs text-text-muted mt-1">
                      Enter the date when this image was taken (Date of Visit)
                    </p>
                  </div>
                  </div>

                  
                </div>
              ))}
            </div>
          </div>
        );
      }

      default:
        return (
          <div className="p-4 bg-page-cream rounded-lg text-text-muted border border-border-soft">
            <p className="text-sm">
              Unknown question type: <span className="font-mono">{questionType}</span>
            </p>
          </div>
        );
    }
  };

  if (loading) {
    return (
      <main className="flex-1 max-w-7xl mx-auto w-full flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-brand-primary animate-spin" />
          <p className="text-text-muted font-medium">Loading questions...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-7xl mx-auto w-full flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-white md:bg-transparent p-4 md:py-8 border-b md:border-b-0 border-border-soft">
        <nav className="flex md:flex-col gap-2 overflow-x-auto no-scrollbar">
          {sections.map((sectionNum) => {
            const sectionQuestions = questionsBySection[sectionNum] || [];
            const answeredCount = sectionQuestions.filter((q) => {
              const val = responses[q.id];
              return val !== undefined && val !== null && val !== false && (typeof val !== 'string' || val.trim() !== '') && (!Array.isArray(val) || val.length > 0);
            }).length;
            const totalCount = sectionQuestions.length;

            return (
              <button
                key={sectionNum}
                onClick={() => setActiveSection(sectionNum)}
                className={`flex-shrink-0 flex items-center justify-between gap-3 px-4 py-3 rounded-xl font-medium transition-all ${
                  activeSection === sectionNum
                    ? 'bg-brand-primary text-white shadow-md'
                    : 'text-text-muted hover:bg-border-soft'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs border ${
                      activeSection === sectionNum ? 'border-white' : 'border-text-muted'
                    }`}
                  >
                    {sectionNum}
                  </span>
                  <span className="whitespace-nowrap">{sectionMetadata[sectionNum].header}</span>
                </div>
                <div
                  className={`text-xs px-2 py-1 rounded-full ${
                    activeSection === sectionNum ? 'bg-white/20' : 'bg-border-soft'
                  }`}
                >
                  {answeredCount}/{totalCount}
                </div>
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col">
        <section className="flex-1 p-4 md:p-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-brand-deep">
              {sectionMetadata[activeSection ?? sections[0] ?? 1]?.title ?? `Section ${activeSection}`}
            </h2>
            {sectionMetadata[activeSection ?? sections[0] ?? 1]?.description && (
              <MarkdownText
                content={sectionMetadata[activeSection ?? sections[0] ?? 1].description}
                className="text-text-muted mt-1"
              />
            )}
            <p className="text-text-muted">
              There are {currentQuestions.length} question{currentQuestions.length !== 1 ? 's' : ''} in this section.
            </p>
          </div>

          <div className="space-y-6">
            {currentQuestions.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-border-soft">
                <p className="text-text-muted font-medium">No questions available for this section.</p>
              </div>
            ) : (
              currentQuestions.map((question, index) => {
                function stripQuestionCode(title: string) {
                  return title.replace(/\(Q(\d+(?:\.\d+)?)\)/i, '');
                }

                const formattedTitle = question.title
                  ? stripQuestionCode(question.title)
                  : `Question ${activeSection}.${index + 1}`;

                const match = (question.title ?? '').match(/\(Q(\d+(?:\.\d+)?)\)/i);
                const questionNumber = match ? `Q${match[1]}` : `${activeSection}.${index + 1}`;

                const isAnswered = (() => {
                  const val = responses[question.id];
                  // For image questions, also consider existing attachments as "answered"
                  if (question.question_type.trim() === 'image') {
                    return (
                      (val !== undefined && val !== null && (!Array.isArray(val) || val.length > 0)) ||
                      existingForQuestion(question.id).length > 0
                    );
                  }
                  return val !== undefined && val !== null && val !== false && (typeof val !== 'string' || val.trim() !== '') && (!Array.isArray(val) || val.length > 0);
                })();

                return (
                  <div
                    key={question.id}
                    role="group"
                    aria-label={formattedTitle.trim()}
                    aria-invalid={showValidation && question.is_required === true && !isAnswered && (!editing || currentUser?.role !== 'admin') || undefined}
                    className={`aria-invalid:border-error bg-white p-6 rounded-2xl border-2 transition-all ${
                      isAnswered ? 'border-brand-primary shadow-md' : 'border-border-soft shadow-sm'
                    }`}
                  >
                    <div className="mb-5">
                      <div className="flex items-start gap-3">
                        <span
                          className={`flex-shrink-0 w-12 h-10 rounded-lg flex items-center justify-center font-bold text-lg transition-colors ${
                            isAnswered ? 'bg-brand-primary text-white' : 'bg-page-cream text-brand-primary'
                          }`}
                        >
                          {questionNumber}
                        </span>
                        <div className="flex-1">
                          <h3 className="font-bold text-brand-deep text-lg leading-tight">
                            <span
                              data-testid={`${question.title}-question-title`}>
                            </span>
                            {formattedTitle}</h3>
                          <MarkdownText
                            content={question.text}
                            className="mt-1 text-sm text-brand-deep/70 leading-snug font-normal"
                          />
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs px-2 py-1 rounded-full bg-page-cream text-text-muted font-medium">
                              {question.question_type.trim()}
                            </span>
                            {question.is_required === true && (!editing || currentUser?.role !== 'admin') && (
                              <span className="text-xs px-2 py-1 rounded-full bg-error-surface text-error font-semibold">
                                {showValidation && !isAnswered ? 'Required — answer missing' : 'Required'}
                              </span>
                            )}
                            {isAnswered && (
                              <span className="text-xs px-2 py-1 rounded-full bg-brand-primary text-white font-medium flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                                Answered
                              </span>
                            )}
                          </div>
                          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-notice-border bg-notice-field-surface px-3 py-2 text-sm font-semibold text-notice-ink">
                            <input
                              type="checkbox"
                              checked={hiddenQuestionIds.has(question.id)}
                              onChange={(event) => setAnswerHidden(question.id, event.target.checked)}
                              className="h-4 w-4 rounded border-notice-border text-notice-ink focus:ring-notice-ink"
                            />
                            <EyeOff className="h-4 w-4" />
                            Hide answer from other stewards
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="pl-0 md:pl-13">{renderQuestionInput(question)}</div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
