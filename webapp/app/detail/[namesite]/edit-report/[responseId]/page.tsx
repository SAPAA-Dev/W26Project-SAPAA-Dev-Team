"use client";

import { getQuestionsOnline, getQuestionResponseType, getDateOfVisitQuestionId } from '@/utils/supabase/forms';
import { isSteward } from '@/utils/supabase/users';
import {
  getFormResponseById,
  getHiddenQuestionIdsByResponseId,
  updateSiteInspectionAnswers,
  getResponseOwnerId,
  getSiteIdForResponse,
} from '@/utils/supabase/reports';
import { updateAttachmentMetadata, insertInspectionAttachments } from '@/utils/supabase/media';
import { createClient } from '@/utils/supabase/client';
import { refreshReportViews } from '@/app/v2/_lib/useApi';
import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, AlertCircle } from "lucide-react";
import UserNavBar from "@/components/HeaderDropdown";
import Image from "next/image";
import MainContent, { ExistingAttachment, LocalImage, type ResponseValue } from "../../new-report/MainContent";
import StickyFooter from "../../new-report/Footer";
import { cancelDestination, saveDestination } from "./returnPath";

// ── Types ───────────────────────────────────────────────────────────────────

export async function getCurrentUser() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  return {
    id: user.id,
    email: user.email ?? '',
    role: user.app_metadata?.role ?? 'steward',
    name: user.user_metadata?.full_name ?? '',
    avatar: user.user_metadata?.avatar_url ?? '',
    phone: user.user_metadata?.phone ?? user.phone ?? undefined,
  };
}

interface Question {
  id: number;
  title: string | null;
  text: string | null;
  question_type: string;
  section: number;
  answers: string[];
  formorder?: number | null;
  is_required?: boolean | null;
}

// One item returned by GET /api/site-images
interface SiteImageItem {
  id: number;
  question_id: number | null;
  storage_key: string | null;
  filename: string | null;
  content_type: string | null;
  file_size_bytes: number | null;
  caption: string | null;
  identifier: string | null;
  site_id: number | null;
  imageUrl: string;
}

interface SupabaseAnswerRow {
  question_id: number;
  obs_value: string | null;
  obs_comm: string | null;
  is_hidden: boolean;
}

interface SectionNavigationState {
  isOnLastSection: boolean;
  canGoPrevious: boolean;
  canGoNext: boolean;
  goToPreviousSection?: () => void;
  goToNextSection?: () => void;
}

// ── Component ────────────────────────────────────────────────────────────────

export default function EditReportPage() {
  const params = useParams<{ namesite: string; responseId: string }>();
  const router = useRouter();
  const namesite = decodeURIComponent(params.namesite as string);
  const responseId = Number(params.responseId);
  const searchParams = useSearchParams();
  const origin = {
    fromV2: searchParams.get("from") === "v2",
    responseId,
    namesite,
    returnTo: searchParams.get("returnTo"),
  };
  const cancelHref = cancelDestination(origin);
  const saveHref = saveDestination(origin);

  const [responses, setResponses] = useState<Record<number | string, ResponseValue>>({});
  const [hiddenQuestionIds, setHiddenQuestionIds] = useState<Set<number>>(new Set());
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentUser, setCurrentUser] = useState<{
    id?: string; email: string; role: string; name: string; avatar: string;
  } | null>(null);
  const [, setIsStewardUser] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Existing attachments (already in AWS - non-removable, metadata editable)
  const [existingAttachments, setExistingAttachments] = useState<ExistingAttachment[]>([]);
  // Track which existing attachments had their metadata changed so we only update those
  const [originalAttachmentMeta, setOriginalAttachmentMeta] = useState<
      Record<number, { caption: string | null; identifier: string | null }>
  >({});

  const [validationAttempted, setValidationAttempted] = useState(false);
  const [showRequiredPopup, setShowRequiredPopup] = useState(false);
  const [missingRequiredQuestionNumbers, setMissingRequiredQuestionNumbers] = useState<string[]>([]);
  const [missingImageMetadataDetails, setMissingImageMetadataDetails] = useState<string[]>([]);
  const [siteId, setSiteId] = useState<number | null>(null);
  const [sectionNavigation, setSectionNavigation] = useState<SectionNavigationState>({
    isOnLastSection: false,
    canGoPrevious: false,
    canGoNext: false,
  });

  const handleSectionStateChange = useCallback((state: {
    isOnLastSection: boolean;
    canGoPrevious: boolean;
    canGoNext: boolean;
    goToPreviousSection: () => void;
    goToNextSection: () => void;
  }) => {
    setSectionNavigation((previousState) => {
      if (
        previousState.isOnLastSection === state.isOnLastSection &&
        previousState.canGoPrevious === state.canGoPrevious &&
        previousState.canGoNext === state.canGoNext &&
        previousState.goToPreviousSection === state.goToPreviousSection &&
        previousState.goToNextSection === state.goToNextSection
      ) {
        return previousState;
      }

      return state;
    });
  }, []);
  
  // ── Init ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      try {
        setIsLoading(true);
  
        const [user, questionsData, existingAnswers, hiddenIds, siteImagesRes, siteRow] = await Promise.all([
          getCurrentUser(),
          getQuestionsOnline(),
          getFormResponseById(responseId),
          getHiddenQuestionIdsByResponseId(responseId),
          fetch(`/api/site-images?responseid=${responseId}`),
          getSiteIdForResponse(responseId),
        ]);
        
        setSiteId(siteRow);
        setCurrentUser(user);
        setQuestions(questionsData || []);
        setResponses(existingAnswers);
        setHiddenQuestionIds(new Set(hiddenIds));
        const { items = [] } = await siteImagesRes.json();
  
        const hydrated: ExistingAttachment[] = items.map((a: SiteImageItem) => ({
          id:              a.id,
          question_id:     a.question_id ?? 0,
          storage_key:     a.storage_key ?? '',
          filename:        a.filename,
          content_type:    a.content_type,
          file_size_bytes: a.file_size_bytes,
          caption:         a.caption,
          identifier:      a.identifier,
          site_id:         a.site_id,
          previewUrl:      a.imageUrl,   // ← presigned GET URL from the route
        }));
  
        setExistingAttachments(hydrated);
  
        const metaSnapshot: Record<number, { caption: string | null; identifier: string | null }> = {};
        hydrated.forEach((a) => {
          metaSnapshot[a.id] = { caption: a.caption, identifier: a.identifier };
        });
        setOriginalAttachmentMeta(metaSnapshot);
  
        if (user?.email) {
          const stewardStatus = await isSteward();
          setIsStewardUser(stewardStatus);
        }
  
        const [ownerId, { data: { user: authUser } }] = await Promise.all([
          getResponseOwnerId(responseId),
          createClient().auth.getUser(),
        ]);
  
        const isOwner = ownerId != null && authUser?.id != null && ownerId === authUser.id;
        const isAdmin = authUser?.app_metadata?.role === 'admin';
        setIsAuthorized(isOwner || isAdmin);
      } catch (err) {
        console.error('Error initializing edit page:', err);
      } finally {
        setIsLoading(false);
      }
    };
  
    init();
  }, [responseId]);

  // ── Helpers ───────────────────────────────────────────────────────────────

  const PRESIGN_ROUTE = "/api/s3/presign";

  async function getPresignedUrl(input: {
    filename: string;
    contentType: string;
    fileSize: number;
    siteId: number;
    responseId: number;
    questionId: number;
    date: string;
    photographer: string;
    identifier: string;
    siteName: string;
  }) {
    const res = await fetch(PRESIGN_ROUTE, {
      method: "POST",
      credentials: "include",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error || "Failed to get presigned URL");
    }
    return (await res.json()) as { uploadUrl: string; key: string; generatedFilename: string };
  }

  async function uploadFileToS3(uploadUrl: string, file: File) {
    const u = new URL(uploadUrl);
    if (window.location.protocol === "https:" && u.protocol !== "https:") {
      throw new Error("Blocked: uploadUrl is not https (mixed content).");
    }
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      mode: "cors",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!putRes.ok) {
      const text = await putRes.text().catch(() => "");
      throw new Error(`S3 upload failed (${putRes.status}): ${text}`);
    }
  }

  const isAnswered = (value: unknown): boolean => {
    if (value === null || value === undefined) return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'boolean') return value === true;
    if (typeof value === 'string') return value.trim().length > 0;
    return true;
  };

  const buildQuestionNumberMap = (formQuestions: Question[]): Record<number, string> => {
    const map: Record<number, string> = {};
    for (const q of formQuestions) {
      const match = (q.title ?? '').match(/\(Q(\d+(?:\.\d+)?)\)/i);
      map[q.id] = match ? `Q${match[1]}` : `Question ${q.id}`;
    }
    return map;
  };

  const sortQuestionNumbers = (questionNumbers: string[]): string[] => {
    const getQuestionNumberValue = (questionNumber: string): number => {
      const match = questionNumber.match(/(\d+(?:\.\d+)?)/);
      return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
    };

    return [...questionNumbers].sort((a, b) => {
      const aValue = getQuestionNumberValue(a);
      const bValue = getQuestionNumberValue(b);

      if (aValue !== bValue) {
        return aValue - bValue;
      }

      return a.localeCompare(b, undefined, { numeric: true });
    });
  };

  const isLocalImageArray = (value: unknown): value is LocalImage[] => {
    return (
      Array.isArray(value) &&
      value.length > 0 &&
      value[0] &&
      value[0].file instanceof File
    );
  };

  const getMissingImageMetadataDetails = (
    currentResponses: Record<number | string, ResponseValue>,
    questionNumberMap: Record<number, string>
  ): string[] => {
    const details: string[] = [];

    for (const [questionId, answer] of Object.entries(currentResponses)) {
      if (!isLocalImageArray(answer)) continue;

      answer.forEach((image, index) => {
        const missingFields: string[] = [];

        if (!image.caption?.trim()) missingFields.push('Caption');
        if (!image.photographer?.trim()) missingFields.push('Photographer');
        if (!image.date?.trim()) missingFields.push('Date');

        if (missingFields.length === 0) return;

        const questionNumber =
          questionNumberMap[Number(questionId)] ?? `Question ${questionId}`;
        const imageLabel = answer.length > 1 ? `image ${index + 1}` : 'image';

        details.push(`${questionNumber} ${imageLabel}: ${missingFields.join(', ')}`);
      });
    }

    return details;
  };

  // ── Submit handler ────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    setSaveError(null);
    setValidationAttempted(true);
    // 1. Required-fields check (exclude image questions - existing images count)
    const questionNumberMap = buildQuestionNumberMap(questions);
    const missingRequired = questions
      .filter((q) => {
        if (currentUser?.role === 'admin' || q.is_required !== true) return false;
        if (q.question_type.trim() === 'image') {
          const hasLocal = isAnswered(responses[q.id]);
          const hasExisting = existingAttachments.some((a) => a.question_id === q.id);
          return !hasLocal && !hasExisting;
        }
        return !isAnswered(responses[q.id]);
      })
      .map((q) => questionNumberMap[q.id] ?? `Question ${q.id}`);
    const missingImageMetadata = getMissingImageMetadataDetails(responses, questionNumberMap);

    if (missingRequired.length > 0 || missingImageMetadata.length > 0) {
      setMissingRequiredQuestionNumbers(sortQuestionNumbers(missingRequired));
      setMissingImageMetadataDetails(missingImageMetadata);
      setShowRequiredPopup(true);
      return;
    }

    setShowRequiredPopup(false);
    setMissingRequiredQuestionNumbers([]);
    setMissingImageMetadataDetails([]);
    setIsSaving(true);

    let answersSaved = false;
    try {
      // 2. Persist regular (non-image) answers - same delete+reinsert logic as before
      const data = await getQuestionResponseType();
      const observationTypeMap = new Map(
        data.map((q) => [String(q.question_id), { obs_value: q.obs_value, obs_comm: q.obs_comm }])
      );

      const answersArray: SupabaseAnswerRow[] = [];

      for (const [questionId, answer] of Object.entries(responses)) {
        if (questionId.includes('_comm')) continue;

        // Skip image question responses - those are handled separately via attachments
        const question = questions.find((q) => q.id === Number(questionId));
        if (question?.question_type.trim() === 'image') continue;

        const questionConfig = observationTypeMap.get(questionId);
        const isValueType = questionConfig?.obs_value == 1;
        const isCommType = questionConfig?.obs_comm == 1;

        if (Array.isArray(answer)) {
          answer.forEach((subAnswer) => {
            const isOther = subAnswer === 'Other';
            const commValue = isOther ? ((responses as Record<string, string | undefined>)[`${questionId}_comm`] ?? null) : null;
            answersArray.push({
              question_id: Number(questionId),
              obs_value: isValueType ? String(subAnswer) : null,
              obs_comm: isOther ? commValue : isCommType ? String(subAnswer) : null,
              is_hidden: hiddenQuestionIds.has(Number(questionId)),
            });
          });
        } else {
          answersArray.push({
            question_id: Number(questionId),
            obs_value: isValueType ? String(answer) : null,
            obs_comm: isCommType ? String(answer) : null,
            is_hidden: hiddenQuestionIds.has(Number(questionId)),
          });
        }
        
      }

      for (const imageQuestion of questions.filter((question) => question.question_type.trim() === 'image')) {
        const hasExistingImage = existingAttachments.some(
          (attachment) => attachment.question_id === imageQuestion.id
        );
        const localImages = responses[imageQuestion.id];
        const hasLocalImage = Array.isArray(localImages)
          && localImages.some((image) => typeof image === 'object' && image !== null && 'file' in image);
        if (hiddenQuestionIds.has(imageQuestion.id) && (hasExistingImage || hasLocalImage)) {
          answersArray.push({
            question_id: imageQuestion.id,
            obs_value: null,
            obs_comm: null,
            is_hidden: true,
          });
        }
      }
      const dateOfVisitQuestionId = await getDateOfVisitQuestionId();
      const inspectionDate = responses[dateOfVisitQuestionId] as string;
      await updateSiteInspectionAnswers(responseId, answersArray, inspectionDate);
      answersSaved = true;

      // 3. Update metadata for any existing attachments that changed
      const metadataUpdates: Promise<void>[] = [];
      for (const attachment of existingAttachments) {
        const original = originalAttachmentMeta[attachment.id];
        const captionChanged = original?.caption !== attachment.caption;
        const identifierChanged = original?.identifier !== attachment.identifier;
        if (captionChanged || identifierChanged) {
          metadataUpdates.push(
            updateAttachmentMetadata(attachment.id, {
              caption: attachment.caption,
              identifier: attachment.identifier,
            })
          );
        }
      }
      await Promise.all(metadataUpdates);

      // Step 4 - upload new local images using the same flow as new-report
      if (siteId) {
        const imageQuestions = questions.filter((q) => q.question_type.trim() === 'image');

        for (const imageQuestion of imageQuestions) {
          const imageList = Array.isArray(responses[imageQuestion.id])
            ? (responses[imageQuestion.id] as LocalImage[]).filter((img) => img.file instanceof File)
            : [];

          if (imageList.length === 0) continue;

          const attachmentRows = [];

          for (const image of imageList) {
            const { uploadUrl, key, generatedFilename } = await getPresignedUrl({
              filename: image.file.name,
              contentType: image.file.type,
              fileSize: image.file.size,
              responseId,
              questionId: imageQuestion.id,
              siteId,
              date: image.date,
              photographer: image.photographer,
              identifier: image.identifier,
              siteName: namesite,
            });

            await uploadFileToS3(uploadUrl, image.file);

            attachmentRows.push({
              response_id: responseId,
              question_id: imageQuestion.id,
              site_id: siteId,
              storage_key: key,
              filename: generatedFilename,
              content_type: image.file.type,
              file_size_bytes: image.file.size,
              caption: image.caption?.trim() || null,
              photographer: image.photographer?.trim() || null,
              identifier: image.identifier?.trim() || null,
              date: image.date?.trim() || null,
            });
          }

          if (attachmentRows.length > 0) {
            await insertInspectionAttachments(attachmentRows);
          }
        }
      }
    } catch (error) {
      console.error('Error saving report:', error);
      if (error instanceof Error && error.message.startsWith('Required questions are missing: ')) {
        setMissingRequiredQuestionNumbers(
          error.message.slice('Required questions are missing: '.length).split(', ')
        );
        setMissingImageMetadataDetails([]);
        setShowRequiredPopup(true);
      } else {
        setSaveError(answersSaved
          ? 'The answers were saved, but the photo changes did not finish. Reload the report before trying again.'
          : 'The report was not saved. Try again.');
      }
      return;
    } finally {
      if (answersSaved) refreshReportViews(responseId, namesite);
      setIsSaving(false);
    }
    router.push(saveHref);
  };

  // ── Loading / auth guards ─────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="min-h-screen classic-page-gradient flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 border-4 border-border-soft border-t-brand-primary rounded-full animate-spin"></div>
        <p className="text-text-muted font-medium">Loading report...</p>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen classic-page-gradient flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-error-surface rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-error" />
          </div>
          <h2 className="text-2xl font-bold text-brand-deep mb-2">Access Denied</h2>
          <p className="text-text-muted mb-6">You can only edit reports that you submitted.</p>
          <button
            onClick={() => router.push(cancelHref)}
            className="classic-action-gradient text-white font-semibold px-6 py-3 rounded-xl hover:shadow-lg transition-all"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-page-cream flex flex-col">

      {/* Required fields popup */}
      {showRequiredPopup && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6">
          <div className="absolute inset-0 bg-brand-deep/80 backdrop-blur-sm" />
          <div className="relative bg-white w-full max-w-lg sm:max-w-xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-border-soft flex items-center gap-3">
              <div className="w-10 h-10 bg-page-cream rounded-full flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-error" />
              </div>
              <h2 className="text-xl font-bold text-brand-deep">Required Questions Missing</h2>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <p className="text-brand-deep font-medium">
                You must answer all required questions and complete required image metadata before saving changes.
              </p>
              {missingRequiredQuestionNumbers.length > 0 && (
                <div className="bg-page-cream border border-border-soft rounded-xl p-4 max-h-64 overflow-y-auto">
                  <p className="text-sm font-semibold text-brand-deep mb-2">Missing required questions:</p>
                  <ul className="list-disc pl-5 text-sm text-text-muted space-y-1">
                    {missingRequiredQuestionNumbers.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}
              {missingImageMetadataDetails.length > 0 && (
                <div className="bg-page-cream border border-border-soft rounded-xl p-4 max-h-64 overflow-y-auto">
                  <p className="text-sm font-semibold text-brand-deep mb-2">Missing required image fields:</p>
                  <ul className="list-disc pl-5 text-sm text-text-muted space-y-1">
                    {missingImageMetadataDetails.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-border-soft bg-page-cream/50">
              <button
                onClick={() => setShowRequiredPopup(false)}
                className="w-full py-3 bg-brand-primary text-white font-bold rounded-xl shadow-lg hover:bg-brand-deep transition-all"
              >
                Back to Form
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
            {/* --- CONSOLIDATED HEADER --- */}
            <header className="classic-header-gradient text-white px-4 sm:px-6 py-4 shadow-lg">
        <div className="max-w-7xl mx-auto">
          <div className="float-right -mt-4"><UserNavBar /></div>

        <button
          onClick={() => router.push(cancelHref)}
          className="flex items-center gap-1.5 text-on-brand hover:text-white transition-colors mb-4 group"
          data-testid="back-button"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-medium">Back to Site</span>
        </button>

        <div className="flex items-start justify-between">

          {/* Left: icon + form info */}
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
              <h1 className="text-3xl font-bold mt-2.5">Edit Inspection Report</h1>
              <div className="text-border-soft">
                <span className="text-base">{namesite}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>

      {/* Form - same MainContent as new-report, extended with existing-attachment props */}
      <MainContent
        editing
        showValidation={validationAttempted}
        responses={responses}
        onResponsesChange={setResponses}
        onSectionStateChange={handleSectionStateChange}
        siteName={namesite}
        currentUser={currentUser}
        existingAttachments={existingAttachments}
        onExistingAttachmentsChange={setExistingAttachments}
        hiddenQuestionIds={hiddenQuestionIds}
        onHiddenQuestionIdsChange={setHiddenQuestionIds}
      />

      <StickyFooter
        questions={questions}
        responses={responses}
        onSubmit={handleSubmit}
        onPreviousSection={sectionNavigation.goToPreviousSection}
        onNextSection={sectionNavigation.goToNextSection}
        submitLabel="Save Changes"
        isSubmitting={isSaving}
        saveError={saveError}
        isSubmitEnabled={sectionNavigation.isOnLastSection}
        canGoPrevious={sectionNavigation.canGoPrevious}
        canGoNext={sectionNavigation.canGoNext}
      />
    </div>
  );
}
