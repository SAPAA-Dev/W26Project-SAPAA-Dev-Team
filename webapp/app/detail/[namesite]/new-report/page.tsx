"use client";

import { getQuestionsOnline, getQuestionResponseType, getDateOfVisitQuestionId } from '@/utils/supabase/forms';
import { isSteward, getCurrentUserUid } from '@/utils/supabase/users';
import {
  addSiteInspectionReport,
  completeSiteInspectionSubmission,
  uploadSiteInspectionAnswers,
  rollbackSiteInspectionSubmission,
} from '@/utils/supabase/reports';
import { getCurrentSiteId } from '@/utils/supabase/sites';
import { insertInspectionAttachments } from '@/utils/supabase/media';
import { createClient } from '@/utils/supabase/client';
import { invalidate } from '@/app/v2/_lib/useApi';
import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter, usePathname } from "next/navigation";
import { 
  ArrowLeft, 
  ShieldCheck, 
  AlertCircle
} from "lucide-react";
import Image from "next/image";
import UserNavBar from "@/components/HeaderDropdown";
import MainContent, { type ResponseValue } from "./MainContent";
import StickyFooter from "./Footer";

export async function getCurrentUser() {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  return {
    id: user.id,
    email: user.email ?? '',
    role: user.app_metadata?.role ?? 'steward',
    name: user.user_metadata?.full_name ?? '',
    avatar: user.user_metadata?.avatar_url ?? '',
    phone: user.user_metadata?.phone ?? user.phone ?? undefined,
  }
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


interface SupabaseAnswer {
  response_id: number; 
  question_id: number;
  obs_value: string | null;
  obs_comm: string | null;
  is_hidden: boolean;
}


interface ImageWithMeta {
  id: string;
  file: File;
  caption: string;
  identifier: string;
  photographer: string;
  date: string;
  siteName: string;
}

interface StoredInspectionDraft {
  version: 1;
  responses: Record<number, ResponseValue>;
  activeSection: number | null;
  hasAccepted: boolean;
  hiddenQuestionIds?: number[];
}

// Drafts written before version 1 kept the answers at the top level of the
// stored object, with no wrapper.
const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isStoredInspectionDraft = (value: unknown): value is StoredInspectionDraft =>
  isPlainObject(value) && value.version === 1 && isPlainObject(value.responses);

// Answers are keyed by question id, and "Other" comments by "<id>_comm".
const DRAFT_RESPONSE_KEY = /^\d+(_comm)?$/;

interface SectionNavigationState {
  activeSection: number | null;
  isOnLastSection: boolean;
  canGoPrevious: boolean;
  canGoNext: boolean;
  goToPreviousSection?: () => void;
  goToNextSection?: () => void;
}


export default function NewReportPage() {
  const pathname = usePathname();
  const params = useParams();
  const router = useRouter();
  const namesite = decodeURIComponent(params.namesite as string);
  const isMountedRef = useRef(true);
  
  const [hasAccepted, setHasAccepted] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  // A ref, not state: the steward check reads it when its fetch resolves, so a
  // slow fetch cannot reopen a popup that a restored draft already closed.
  const hasDismissedVerificationRef = useRef(false);
  const [responses, setResponses] = useState<Record<number, ResponseValue>>({});
  const [hiddenQuestionIds, setHiddenQuestionIds] = useState<Set<number>>(new Set());
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentUser, setCurrentUser] = useState<{ email: string; role: string; name: string; avatar: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStewardUser, setIsStewardUser] = useState(false);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [showRequiredPopup, setShowRequiredPopup] = useState(false);
  const [missingRequiredQuestionNumbers, setMissingRequiredQuestionNumbers] = useState<string[]>([]);
  const [missingImageMetadataDetails, setMissingImageMetadataDetails] = useState<string[]>([]);
  const [draftKey, setDraftKey] = useState<string | null>(null);
  const [isDraftLoaded, setIsDraftLoaded] = useState(false);
  const [restoredActiveSection, setRestoredActiveSection] = useState<number | null>(null);
  const [hasDroppedDraftPhotos, setHasDroppedDraftPhotos] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitFailed, setSubmitFailed] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [sectionNavigation, setSectionNavigation] = useState<SectionNavigationState>({
    activeSection: null,
    isOnLastSection: false,
    canGoPrevious: false,
    canGoNext: false,
  });

  const handleSectionStateChange = useCallback((state: {
    activeSection: number | null;
    isOnLastSection: boolean;
    canGoPrevious: boolean;
    canGoNext: boolean;
    goToPreviousSection: () => void;
    goToNextSection: () => void;
  }) => {
    setSectionNavigation((previousState) => {
      if (
        previousState.activeSection === state.activeSection &&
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

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);


  useEffect(() => {
    const fetchUserAndCheckSteward = async () => {
      try {
        const user = await getCurrentUser();
        setCurrentUser(user);
        
        if (user?.email) {
          const stewardStatus = await isSteward();
          setIsStewardUser(stewardStatus);

          if (!stewardStatus && !hasDismissedVerificationRef.current) {
            setHasAccepted(false);   //new
            setShowVerification(true);
          }
        } else if (!hasDismissedVerificationRef.current) {
          setHasAccepted(false);
          setShowVerification(true);
        }
      } catch (err) {
        console.error('Error fetching user:', err);
        setCurrentUser(null);
        if (!hasDismissedVerificationRef.current) {
        setShowVerification(true);
       }
      } finally {
        setIsLoading(false);
      }
    };
    
      fetchUserAndCheckSteward();
    }, []);

  useEffect(() => {
    async function fetchQuestions() {
      try {
        const data = await getQuestionsOnline();
        setQuestions(data || []);
      } catch (error) {
        console.error('Error fetching questions:', error);
      }
    }
    fetchQuestions();
  }, []);



  //added
  useEffect(() => {
    const initDraftKey = async () => {
      try {
        const userUid = await getCurrentUserUid();
        const siteId = await getCurrentSiteId(namesite);

        if (userUid && siteId) {
          const key = `inspection-draft-${userUid}-${siteId}`;
          setDraftKey(key);
          return;
        }
      } catch (error) {
        console.error('Error restoring the inspection draft:', error);
      }

      // There is no draft to wait for, so the form does not hold back.
      setIsDraftLoaded(true);
    };

    initDraftKey();
  }, [namesite]);


  useEffect(() => {
    if (!draftKey) return;

    try {
      const savedDraft = localStorage.getItem(draftKey);

      if (savedDraft) {
          const parsed = JSON.parse(savedDraft);

          let storedDraft: StoredInspectionDraft;
          if (isStoredInspectionDraft(parsed)) {
            storedDraft = parsed;
          } else if (isPlainObject(parsed) && !('version' in parsed)) {
            storedDraft = { version: 1, responses: parsed as Record<number, ResponseValue>, activeSection: null, hasAccepted: false };
          } else {
            // Anything else would be read as answers and break the submission.
            throw new Error('The saved inspection draft has an unknown shape.');
          }

          // Photos are local files, which a draft cannot keep, so they are
          // dropped here and the steward is told to add them again.
          let droppedPhotos = false;
          const normalizedResponses = Object.fromEntries(
            Object.entries(storedDraft.responses).filter(([key]) => DRAFT_RESPONSE_KEY.test(key)).map(([key, value]) => {
              if (Array.isArray(value)) {
                return [
                  key,
                  value.map((item) => {
                    if (item && typeof item === 'object' && 'previewUrl' in item) {
                      droppedPhotos = true;
                      return null;
                    }
                    return item;
                  })
                  .filter(Boolean),
                ];
              }
              return [key, value];
            })
          );

          // eslint-disable-next-line react-hooks/set-state-in-effect -- restores the saved draft once its storage key is known; localStorage is only readable after mount
          setResponses(normalizedResponses);
          setHiddenQuestionIds(new Set(
            (storedDraft.hiddenQuestionIds ?? []).filter(
              (questionId): questionId is number => Number.isSafeInteger(questionId) && questionId > 0
            )
          ));
          setRestoredActiveSection(typeof storedDraft.activeSection === 'number' ? storedDraft.activeSection : null);
          setHasDroppedDraftPhotos(droppedPhotos);

          // The steward already agreed to the disclaimer for this draft, so the
          // popup must not come back.
          if (storedDraft.hasAccepted === true) {
            setHasAccepted(true);
            hasDismissedVerificationRef.current = true;
            setShowVerification(false);
          }
      }
    } catch (error) {
      // A draft that cannot be read must not keep the form on the loading
      // screen, so drop it and start a fresh one.
      console.error('Discarding an unreadable inspection draft:', error);
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // Storage is not available, so there is nothing to remove.
      }
    } finally {
      setIsDraftLoaded(true); // VERY IMPORTANT
    }
  }, [draftKey]);



    

  useEffect(() => {
    if (!draftKey || !isDraftLoaded) return;

    const draftToStore: StoredInspectionDraft = {
      version: 1,
      responses,
      // Until the form reports a section (or if questions fail to load), keep
      // the section the restored draft had.
      activeSection: sectionNavigation.activeSection ?? restoredActiveSection,
      // Ticking the box is not enough: the disclaimer only counts as accepted
      // once the steward has pressed "Continue to Form" and the popup closed.
      hasAccepted: hasAccepted && !showVerification,
      hiddenQuestionIds: [...hiddenQuestionIds],
    };

    try {
      localStorage.setItem(draftKey, JSON.stringify(draftToStore));
    } catch (error) {
      // Storage is blocked or full: the draft is lost, but the form stays open.
      console.error('Could not save the inspection draft:', error);
    }
  }, [responses, hiddenQuestionIds, draftKey, isDraftLoaded, sectionNavigation.activeSection, restoredActiveSection, hasAccepted, showVerification]);






  const handleResponsesChange = (newResponses: Record<number, ResponseValue>) => {


    setResponses(newResponses);
  };



  const isAnswered = (value: unknown): boolean => {
    if (value === null || value === undefined) return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "boolean") return value === true;
    if (typeof value === "string") return value.trim().length > 0;
    return true;
  };

  const buildQuestionNumberMap = (formQuestions: Question[]): Record<number, string> => {
    const questionNumberMap: Record<number, string> = {};
    for (const question of formQuestions) {
      const match = (question.title ?? '').match(/\(Q(\d+(?:\.\d+)?)\)/i);
      questionNumberMap[question.id] = match ? `Q${match[1]}` : `Question ${question.id}`;
    }
    return questionNumberMap;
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

  const getMissingImageMetadataDetails = (
    currentResponses: Record<number, ResponseValue>,
    questionNumberMap: Record<number, string>
  ): string[] => {
    const details: string[] = [];

    for (const [questionId, answer] of Object.entries(currentResponses)) {
      if (!isImageWithMetaArray(answer)) continue;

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
      console.error("Presign route failed:", err);
      throw new Error(
        err?.error || err?.message || `Failed to get presigned URL (${res.status})`
      );
    }

    return (await res.json()) as {
            uploadUrl: string;
            key: string;
            generatedFilename: string;
          };
  }

  async function uploadFileToS3(uploadUrl: string, file: File) {
  // 1) Validate URL + detect mixed content
  const u = new URL(uploadUrl);

  if (window.location.protocol === "https:" && u.protocol !== "https:") {
    throw new Error("Blocked: uploadUrl is not https (mixed content).");
  }

  // 2) Actually upload
  try {
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      mode: "cors", // explicit
      headers: { "Content-Type": file.type },
      body: file,
    });

    // If we reach here, browser allowed the request.
    if (!putRes.ok) {
      const text = await putRes.text().catch(() => "");
      console.error("S3 responded:", putRes.status, text);
      throw new Error(`S3 upload failed (${putRes.status})`);
    }
  } catch (e) {
    // If we're here, browser blocked the request (CORS/network/mixed content)
    console.error("Upload blocked at fetch level:", e);
    throw e;
  }
}


  const isImageWithMetaArray = (value: unknown): value is ImageWithMeta[] => {
    return (
      Array.isArray(value) &&
      value.length > 0 &&
      value[0] &&
      value[0].file instanceof File  //Now answer[0] is not a File anymore.
                                     //It is an object that contains a file
    );
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };


  const handleSubmit = async () => {
    setValidationAttempted(true);
    // Prevent multiple submissions
    if (isSubmitting) return;
    setSubmitFailed(false);
    
    const questionNumberMap = buildQuestionNumberMap(questions);
    const missingRequiredNumbers = questions
      .filter((question) => question.is_required === true && !isAnswered(responses[question.id]))
      .map((question) => questionNumberMap[question.id] ?? `Question ${question.id}`);
    const missingImageMetadata = getMissingImageMetadataDetails(responses, questionNumberMap);

    if (missingRequiredNumbers.length > 0 || missingImageMetadata.length > 0) {
      setMissingRequiredQuestionNumbers(sortQuestionNumbers(missingRequiredNumbers));
      setMissingImageMetadataDetails(missingImageMetadata);
      setShowRequiredPopup(true);
      showToast("Please complete all required questions and uploaded image fields before submitting.");
      return;
    }

    setShowRequiredPopup(false);
    setMissingRequiredQuestionNumbers([]);
    setMissingImageMetadataDetails([]);
    setIsSubmitting(true);

    let siteInspectionReportId: number | null = null;

    try {
      const siteId = await getCurrentSiteId(namesite);
      const dateOfVisitQuestionId = await getDateOfVisitQuestionId();
      const inspectionDate = responses[dateOfVisitQuestionId] as string;
      const { id: responseId } = await addSiteInspectionReport(siteId, inspectionDate);
      siteInspectionReportId = responseId;

      // We need to figure out whether the answer to each question should be placed in the obs_value or obs_comm column in Supabase
      // So we convert the question response types into a map that we can search for it
      const data = await getQuestionResponseType();
      const observationTypeMap = new Map(
        data.map(q => [
          String(q.question_id), 
          { obs_value: q.obs_value, obs_comm: q.obs_comm }
        ])
      );

      // Initialize an array to hold all the objects/dictionaries that represent each row in the answers table
      //what goes into answers table: response_id, question_id, obs_value, obs_comm
      const answersArray: SupabaseAnswer[] = [];  


      //what goes into attachments table: response_id, question_id, storage_key, filename, content_type, file_size_bytes, caption, identifier
      // We also need to prepare the data for the attachments table, which means we need to generate the S3 keys for each uploaded file and store those in an array of objects/dictionaries as well
      const attachmentsRows: Array<{
        response_id: number | null;
        question_id: number;
        site_id: number;
        storage_key: string;
        filename?: string | null;
        content_type?: string | null;
        file_size_bytes?: number | null;
        caption?: string | null;
        photographer?: string | null;
        identifier?: string | null;
        date?: string | null;
      }> = [];



      //image  
      for (const [questionId, answer] of Object.entries(responses)) {
        if (isImageWithMetaArray(answer)) {
              const imageList = answer;

              for (const image of imageList) {
                const file = image.file;
                // 1) get presigned URL + generated key from your API

                if (!image.caption.trim()) {
                  throw new Error("Each uploaded image must have a caption.");
                }
                if (!image.date?.trim()) {
                  throw new Error("Each uploaded image must have a date.");
                }    
                
                if (image.identifier && image.identifier.replace(/\s/g, '').length > 20) {
                  throw new Error("Identifier must be 20 characters or fewer (excluding spaces).");
                }

                if (!image.photographer.trim()) {
                  throw new Error("Each uploaded image must include the photographer name.");
                }

                if (image.photographer.replace(/\s/g, '').length > 25) {
                  throw new Error("Photographer name must be 25 characters or fewer.");
                }    
                                
                const { uploadUrl, key, generatedFilename } = await getPresignedUrl({
                  
                  filename: file.name,
                  contentType: file.type,
                  fileSize: file.size,
                  responseId,
                  questionId: Number(questionId),
                  siteId: Number(siteId),
                  date: image.date,
                  photographer: image.photographer,
                  identifier: image.identifier,
                  siteName: namesite,
                }); 

                // 2) upload the file to S3 using the presigned URL
                await uploadFileToS3(uploadUrl, file);
                
                attachmentsRows.push({
                    response_id: responseId,
                    question_id: Number(questionId),
                    site_id: Number(siteId),
                    storage_key: key,
                    filename: generatedFilename,
                    content_type: file.type,
                    file_size_bytes: file.size,
                    caption: image.caption.trim() || null,
                    photographer: image.photographer.trim() || null,
                    identifier: image.identifier.trim() || null,
                    date: image.date.trim() || null,
                  });
              }

              if (hiddenQuestionIds.has(Number(questionId))) {
                answersArray.push({
                  response_id: responseId,
                  question_id: Number(questionId),
                  obs_value: null,
                  obs_comm: null,
                  is_hidden: true,
                });
              }

              // Do NOT put image data into answers
              continue;
            }

            if (String(questionId).includes('_comm')) continue;

            const questionConfig = observationTypeMap.get(questionId);
            const isValueType = questionConfig?.obs_value == 1;
            const isCommType = questionConfig?.obs_comm == 1;
            
            const commValue = (responses as Record<string, string | undefined>)[`${questionId}_comm`] ?? null;
            
            if (Array.isArray(answer)) {
                answer.forEach(subAnswer => {
                    const isOther = subAnswer === 'Other';
                    answersArray.push({
                        response_id: responseId,
                        question_id: Number(questionId),
                        obs_value: isValueType ? String(subAnswer) : null,
                        obs_comm: isOther ? commValue : (isCommType ? String(subAnswer) : null),
                        is_hidden: hiddenQuestionIds.has(Number(questionId)),
                    });
                });
            } else {
                const isOther = answer === 'Other';
                answersArray.push({
                    response_id: responseId,
                    question_id: Number(questionId),
                    obs_value: isValueType ? String(answer) : null,
                    obs_comm: isOther ? commValue : (isCommType ? String(answer) : null),
                    is_hidden: hiddenQuestionIds.has(Number(questionId)),
                });
            }
          }
      if (answersArray.length > 0) {
        await uploadSiteInspectionAnswers(answersArray);
      }

      if (attachmentsRows.length > 0) {
        await insertInspectionAttachments(attachmentsRows);
      }
      await completeSiteInspectionSubmission(responseId);
    } catch (error) {
      console.error(error);
      if (isMountedRef.current) {
        setSubmitFailed(true);
      }
      if (siteInspectionReportId !== null) {
        try {
          await rollbackSiteInspectionSubmission(siteInspectionReportId);
        } catch (rollbackError) {
          console.error('Failed to roll back incomplete submission:', rollbackError);
        }
      }
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
      return;
    }

    if (draftKey) {
      try {
        localStorage.removeItem(draftKey);
      } catch (error) {
        console.error('Could not clear the inspection draft:', error);
      }
    }

    invalidate('sites');
    invalidate(`site:${namesite}`);
    invalidate(`site-reports:${namesite}`);
    invalidate(`site-visits:${namesite}`);
    invalidate('reports');
    invalidate('me');
    invalidate('profile:');
    if (isMountedRef.current) {
      router.push('/v2/sites?submitted=true');
    }
  };

  // The form waits for the draft, so that a steward who returns to a saved
  // draft lands on the section they left, with no verification popup flash.
  if (isLoading || !isDraftLoaded) {
    return (
           <div className="min-h-screen classic-page-gradient flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 border-4 border-border-soft border-t-brand-primary rounded-full animate-spin"></div>
        <p className="text-text-muted font-medium">Loading inspection form...</p>
      </div>
    );
  }

  const notice = submitFailed
    ? 'Could not submit your report. Your answers are still in the form. Try again.'
    : toastMessage;

  return (
    <div className={`min-h-screen bg-page-cream flex flex-col ${showVerification ? 'overflow-hidden max-h-screen' : ''}`}>

      {notice && (
        <div role="alert" className="fixed top-5 right-5 z-[200] max-w-md animate-in slide-in-from-top-2 fade-in duration-300">
          <div className="bg-error text-white px-4 py-3 rounded-xl shadow-xl border border-red-300">
            <p className="text-sm font-medium">{notice}</p>
          </div>
        </div>
      )}
            
      {/* --- VERIFICATION POPUP  --- */}
      {showVerification && !isStewardUser && (
        <div data-testid="fine-print-modal" className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
           <div 
            data-testid="fine-print-overlay"
            className="absolute inset-0 bg-brand-deep/80 backdrop-blur-sm"
          />
          <div className="relative bg-white w-full max-w-lg sm:max-w-xl lg:max-w-2xl rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden lg:max-h-none overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="p-6 border-b border-border-soft flex items-center gap-3">
              <div className="w-10 h-10 bg-page-cream rounded-full flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 text-brand-primary" />
              </div>
              <h2 className="text-xl font-bold text-brand-deep">The Fine Print Up Front</h2>
            </div>

            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
              <p className="font-medium text-brand-deep">Before proceeding with the site inspection form:</p>
              
              <div className="bg-page-cream p-4 rounded-xl flex gap-3 items-start">
                <AlertCircle className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
                <div className="text-sm leading-relaxed text-text-muted">
                  <p className="font-semibold text-brand-deep mb-2">Important Notice:</p>
                  <section className="space-y-4">
                    <p>
                      This reporting system is <strong>not</strong> intended for emergencies.
                      If you encounter any of the situations below, please use the appropriate
                      contact instead:
                    </p>

                    <ul className="list-disc pl-6 space-y-3">
                      <li>
                        <strong>Emergency situations:</strong> Call <strong>911</strong> or
                        contact your local RCMP or police detachment.
                      </li>
                      <li>
                        <strong>Significant damage or disturbances on public land:</strong>{" "}
                        Report illegal activity or public safety issues by calling{" "}
                        <a
                          href="https://www.alberta.ca/report-illegal-activity-call-310-land"
                          target="_blank"
                          className="underline text-brand-primary"
                        >
                          310-LAND
                        </a>.
                      </li>
                      <li>
                        <strong>Poaching or wildlife concerns:</strong>{" "}
                        Report suspicious or illegal hunting, fishing, or dangerous wildlife
                        encounters{" "}
                        <a
                          href="https://www.alberta.ca/report-poacher"
                          target="_blank"
                          className="underline text-brand-primary"
                        >
                          online
                        </a>{" "}
                        or by phone at <strong>1-800-642-3800</strong>.
                      </li>
                    </ul>
                  </section>
                </div>
              </div>
              
              <label className="flex items-start gap-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  data-testid="terms-checkbox" 
                  checked={hasAccepted}
                  onChange={(e) => setHasAccepted(e.target.checked)}
                  className="w-5 h-5 mt-1 rounded border-border-soft text-brand-primary focus:ring-brand-primary"
                />
                <div className="text-sm text-text-gray leading-relaxed">
                  By agreeing to this, I understand that this form is being used solely for 
                  filling out <strong>Site Inspections</strong> and <strong>not for EMERGENCIES</strong>. I also
                  acknowledge that this Site Inspection is carried out on my own accord.
                  
                  <div className="mt-3">
                    I have read and agree to the{" "}
                    <Link href={{ pathname: "/terms", query: { from: pathname } }}>
                      <span className="text-brand-primary underline font-medium hover:text-brand-deep transition-colors">
                        terms and conditions
                      </span>
                    </Link>
                  </div>
                </div>
              </label>
            </div>

            <div className="p-6 border-t border-border-soft bg-page-cream/50 space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => router.push(`/detail/${encodeURIComponent(namesite)}`)}
                  className="w-full sm:flex-1 py-3 text-text-muted font-bold hover:bg-border-soft rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!hasAccepted}
                  onClick={() => {
                    setShowVerification(false);
                    hasDismissedVerificationRef.current = true;
                  }}
                  className="w-full sm:flex-[2] py-3 bg-brand-primary text-white font-bold rounded-xl shadow-lg hover:bg-brand-deep disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Continue to Form
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showRequiredPopup && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6">
          <div 
            data-testid="required-popup-overlay"
            className="absolute inset-0 bg-brand-deep/80 backdrop-blur-sm"
          />
          <div className="relative bg-white w-full max-w-lg sm:max-w-xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-4 sm:p-6 border-b border-border-soft flex items-center gap-3">
              <div className="w-10 h-10 bg-page-cream rounded-full flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-error" />
              </div>
              <h2 className="text-xl font-bold text-brand-deep">Required Questions Missing</h2>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <p className="text-brand-deep font-medium">
                You must answer all required questions and complete required image metadata before submitting this report.
              </p>
              {missingRequiredQuestionNumbers.length > 0 && (
                <div className="bg-page-cream border border-border-soft rounded-xl p-4 max-h-64 overflow-y-auto">
                  <p className="text-sm font-semibold text-brand-deep mb-2">
                    Missing required question numbers:
                  </p>
                  <ul className="list-disc pl-5 text-sm text-text-muted space-y-1">
                    {missingRequiredQuestionNumbers.map((questionNumber) => (
                      <li key={questionNumber}>{questionNumber}</li>
                    ))}
                  </ul>
                </div>
              )}
              {missingImageMetadataDetails.length > 0 && (
                <div className="bg-page-cream border border-border-soft rounded-xl p-4 max-h-64 overflow-y-auto">
                  <p className="text-sm font-semibold text-brand-deep mb-2">
                    Missing required image fields:
                  </p>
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
                type="button"
                onClick={() => setShowRequiredPopup(false)}
                className="w-full py-3 bg-brand-primary text-white font-bold rounded-xl shadow-lg hover:bg-brand-deep transition-all"
              >
                Back to Form
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- CONSOLIDATED HEADER --- */}
      <header className="classic-header-gradient text-white px-4 sm:px-6 py-4 shadow-lg">
        <div className="max-w-7xl mx-auto">
          <div className="float-right -mt-4"><UserNavBar /></div>

        <button
          type="button"
          onClick={() => router.push(`/detail/${encodeURIComponent(namesite)}`)}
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
              <h1 className="text-3xl font-bold mt-2.5">Site Inspection Form</h1>
              <div className="text-border-soft">
                <span className="text-base">{namesite}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>

      {hasDroppedDraftPhotos && (
        <div data-testid="draft-photos-note" role="status" className="max-w-7xl w-full mx-auto px-4 sm:px-6 mt-4">
          <div className="bg-white border border-border-soft rounded-xl px-4 py-3 flex items-start gap-3 text-sm text-brand-deep">
            <AlertCircle className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
            <p>Your saved draft was restored, but photos are not kept in a draft. Please add your photos again before you submit.</p>
          </div>
        </div>
      )}

      {/* --- MAIN LAYOUT --- */}
      <MainContent
        showValidation={validationAttempted}
        responses={responses}
        onResponsesChange={handleResponsesChange}
        onSectionStateChange={handleSectionStateChange}
        siteName={namesite}
        currentUser={currentUser}
        restoredActiveSection={restoredActiveSection}
        hiddenQuestionIds={hiddenQuestionIds}
        onHiddenQuestionIdsChange={setHiddenQuestionIds}
      />


      {/* --- STICKY FOOTER --- */}
      <StickyFooter 
        questions={questions}
        responses={responses}
        onSubmit={handleSubmit}
        onPreviousSection={sectionNavigation.goToPreviousSection}
        onNextSection={sectionNavigation.goToNextSection}
        isSubmitting={isSubmitting}
        isSubmitEnabled={sectionNavigation.isOnLastSection}
        canGoPrevious={sectionNavigation.canGoPrevious}
        canGoNext={sectionNavigation.canGoNext}
      />
    </div>
  );
}
