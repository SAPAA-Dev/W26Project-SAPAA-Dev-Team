'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ACCESS_REASONS, isAccessReason, type SavedSignupRequest } from '@/lib/accessRequestReasons';
import { useRouter } from 'next/navigation';
import { useSignOut } from '@/hooks/useSignOut';
import type { AccessRequestStatus } from '@/lib/accessRequestStatus';
import type { AccessTerms } from './page';
import { Loader2 } from 'lucide-react';
import AccessRequestStatusCard, { AccessRequestCard as Card } from './AccessRequestStatusCard';

type Props = {
  userId: string;
  email: string;
  initialFullName: string;
  providerLabel: string | null;
  terms: AccessTerms | null;
  savedSignupRequest?: SavedSignupRequest | null;
  signupConsentVersion?: number;
  existingRequest: AccessRequestStatus | null;
  statusUnavailable?: boolean;
};

type Draft = {
  fullName: string;
  reason: string;
  otherDetails: string;
};

type FieldErrors = {
  fullName?: string;
  reason?: string;
  otherDetails?: string;
  terms?: string;
};

function draftKeyFor(userId: string) {
  return `sapaa-access-request-draft:${userId}`;
}

function readDraft(userId: string): Partial<Draft> | null {
  try {
    const raw = window.localStorage.getItem(draftKeyFor(userId));
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const draft = value as Partial<Draft>;
    if (typeof draft.reason === 'string' && draft.reason.trim()) {
      const reason = draft.reason.trim();
      if (!isAccessReason(reason)) {
        return { ...draft, reason: 'Other', otherDetails: [reason, draft.otherDetails]
          .filter((text) => typeof text === 'string' && text.trim()).join('\n') };
      }
      return { ...draft, reason };
    }
    return draft;
  } catch {
    return null;
  }
}

function saveDraft(userId: string, draft: Draft) {
  try {
    window.localStorage.setItem(draftKeyFor(userId), JSON.stringify(draft));
  } catch {
    // A private window or a full storage area is not a reason to lose the form.
  }
}

function clearDraft(userId: string) {
  try {
    window.localStorage.removeItem(draftKeyFor(userId));
  } catch {
    // See saveDraft.
  }
}

export default function AccessRequestClient({
  userId,
  email,
  initialFullName,
  providerLabel,
  terms,
  savedSignupRequest = null,
  signupConsentVersion,
  existingRequest,
  statusUnavailable = false,
}: Props) {
  const router = useRouter();
  const { signOut, error: signOutError } = useSignOut(() => router.push('/login'));

  const savedTermsAccepted = !!savedSignupRequest && !!terms && signupConsentVersion === terms.version;
  const [useSignupConsent, setUseSignupConsent] = useState(savedTermsAccepted);
  const [fullName, setFullName] = useState(savedSignupRequest?.fullName || initialFullName);
  const [reason, setReason] = useState(savedSignupRequest?.reason ?? '');
  const [otherDetails, setOtherDetails] = useState(savedSignupRequest?.otherDetails ?? '');
  const [acceptedTermOne, setAcceptedTermOne] = useState(savedTermsAccepted);
  const [acceptedTermTwo, setAcceptedTermTwo] = useState(savedTermsAccepted);
  const [activeTerms, setActiveTerms] = useState(terms);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(
    savedSignupRequest && terms && savedSignupRequest.termsVersion !== terms.version
      ? 'The terms changed after you signed up. Review and accept the current terms.'
      : null,
  );
  const [draftStatus, setDraftStatus] = useState<'loading' | 'new' | 'restored'>('loading');
  const autoSubmitted = useRef(false);
  const [busy, setBusy] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<AccessRequestStatus | null>(null);
  const request = existingRequest ?? submittedRequest;

  const fullNameRef = useRef<HTMLInputElement>(null);
  const reasonRef = useRef<HTMLSelectElement>(null);
  const otherDetailsRef = useRef<HTMLTextAreaElement>(null);
  const termOneRef = useRef<HTMLInputElement>(null);

  // Read browser storage after hydration and before saving or submitting the form.
  /* eslint-disable react-hooks/set-state-in-effect -- Restore the browser-only draft after hydration. */
  useEffect(() => {
    if (request) {
      clearDraft(userId);
      return;
    }
    if (statusUnavailable) return;
    const draft = readDraft(userId);
    if (typeof draft?.fullName === 'string') setFullName(draft.fullName);
    if (typeof draft?.reason === 'string') setReason(draft.reason);
    if (typeof draft?.otherDetails === 'string') setOtherDetails(draft.otherDetails);
    setDraftStatus(draft ? 'restored' : 'new');
  }, [request, statusUnavailable, userId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (draftStatus === 'loading' || request || statusUnavailable || !activeTerms) return;
    saveDraft(userId, { fullName, reason, otherDetails });
  }, [draftStatus, userId, fullName, reason, otherDetails, request, statusUnavailable, activeTerms]);

  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (draftStatus !== 'new' || autoSubmitted.current || !useSignupConsent || request || statusUnavailable) return;
    autoSubmitted.current = true;
    formRef.current?.requestSubmit();
  }, [draftStatus, useSignupConsent, request, statusUnavailable]);

  if (statusUnavailable || request) {
    return <AccessRequestStatusCard request={request} statusUnavailable={statusUnavailable} />;
  }

  if (!activeTerms) {
    return (
      <Card>
        <div className="text-center">
          <h1 className="text-3xl font-bold text-brand-deep mb-3">Access requests are not available yet</h1>
          <p className="text-text-muted leading-relaxed mb-6">
            SAPAA has not published the access terms. Try again later.
          </p>
          <a href="/access-request" className="mb-6 inline-block font-semibold text-brand-deep underline">Reload page</a>
          <button
            type="button"
            onClick={() => { void signOut(); }}
            className="w-full classic-action-gradient text-white font-bold py-4 px-4 rounded-xl transition-all shadow-lg hover:shadow-xl"
          >
            Sign out
          </button>
          {signOutError && (
            <p role="alert" className="mt-3 text-sm font-medium text-error">{signOutError}</p>
          )}
        </div>
      </Card>
    );
  }

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!fullName.trim()) errors.fullName = 'Enter your full name.';
    if (!isAccessReason(reason)) errors.reason = 'Choose a reason for access.';
    if (reason === 'Other' && !otherDetails.trim()) errors.otherDetails = 'Enter other details for your reason for access.';
    if (otherDetails.length > 2000) errors.otherDetails = 'Other details must be 2000 characters or fewer.';
    if (!acceptedTermOne || !acceptedTermTwo) errors.terms = 'Accept both terms to continue.';
    return errors;
  };

  const submitRequest = async () => {
    setServerError(null);

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      if (errors.fullName) fullNameRef.current?.focus();
      else if (errors.reason) reasonRef.current?.focus();
      else if (errors.otherDetails) otherDetailsRef.current?.focus();
      else termOneRef.current?.focus();
      return;
    }

    setBusy(true);
    try {
      const response = await fetch('/api/access-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          reason,
          otherDetails,
          acceptedTermOne,
          acceptedTermTwo,
          termsVersion: activeTerms.version,
          ...(useSignupConsent && { useSignupConsent: true }),
        }),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 409 && data && typeof data === 'object'
          && 'code' in data && (data.code === 'TERMS_CHANGED' || data.code === 'SIGNUP_CONSENT_UNAVAILABLE')) {
          setUseSignupConsent(false);
          setAcceptedTermOne(false);
          setAcceptedTermTwo(false);
          if (data.code === 'SIGNUP_CONSENT_UNAVAILABLE') {
            setServerError('Review and accept the current terms.');
            termOneRef.current?.focus();
            return;
          }
          setActiveTerms(null);
          const latestResponse = await fetch('/api/access-terms', { cache: 'no-store' });
          const latest: unknown = await latestResponse.json().catch(() => null);
          if (latestResponse.ok && latest && typeof latest === 'object' && 'version' in latest
            && Number.isSafeInteger(latest.version) && (latest.version as number) > 0
            && 'terms' in latest
            && Array.isArray(latest.terms) && latest.terms.length === 2
            && latest.terms.every((term) => typeof term === 'string' && term.trim())) {
            setActiveTerms({ version: latest.version as number,
              termOne: latest.terms[0], termTwo: latest.terms[1] });
            setServerError('The terms changed. Review and accept the current terms.');
          }
          return;
        }
        const message = data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : 'Unable to save your access request. Try again.';
        setServerError(message);
        return;
      }

      const saved = data && typeof data === 'object' && 'request' in data
        ? (data as { request: AccessRequestStatus }).request
        : null;
      if (!saved) {
        setServerError('Unable to confirm your request. Try again.');
        return;
      }
      clearDraft(userId);
      setSubmittedRequest(saved);
    } catch {
      setServerError('Unable to save your access request. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void submitRequest();
  };

  const fieldClass = (invalid: boolean) =>
    `block w-full rounded-xl border-2 bg-white px-4 py-3 text-text-primary placeholder:text-text-muted classic-field-focus focus:border-transparent transition-all ${
      invalid ? 'border-error' : 'border-input-border-strong'
    }`;

  return (
    <Card>
      <h1 className="text-3xl font-bold text-brand-deep mb-2">Request access</h1>
      <p className="text-text-muted leading-relaxed mb-2">
        Complete this form to ask for access to the SAPAA application. An administrator will review
        your request.
      </p>
      <p className="text-sm text-text-muted mb-6">
        {providerLabel ? `Signed in with ${providerLabel}. ` : ''}
        Your email is <span className="font-semibold text-text-primary">{email}</span>.
      </p>

      {(serverError || Object.keys(fieldErrors).length > 0) && (
        <div role="alert" className="mb-6 rounded-xl border-2 border-error bg-error-surface px-4 py-3 text-error">
          <p className="font-semibold">Your request was not sent.</p>
          <p className="text-sm">Check the highlighted fields and try again.</p>
          {serverError && <p className="mt-2 text-sm font-medium">{serverError}</p>}
        </div>
      )}

      <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="fullName" className="block text-sm font-semibold text-brand-deep mb-2">
            Full name <span className="font-normal text-text-muted">(required)</span>
          </label>
          <input
            id="fullName"
            ref={fullNameRef}
            type="text"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            maxLength={200}
            autoComplete="name"
            aria-invalid={!!fieldErrors.fullName}
            aria-describedby={fieldErrors.fullName ? 'fullName-error' : undefined}
            className={fieldClass(!!fieldErrors.fullName)}
          />
          {fieldErrors.fullName && (
            <p id="fullName-error" className="mt-2 text-sm font-medium text-error">
              {fieldErrors.fullName}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-semibold text-brand-deep mb-2">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            readOnly
            aria-describedby="email-hint"
            className={`${fieldClass(false)} bg-page-cream text-text-muted`}
          />
          <p id="email-hint" className="mt-2 text-sm text-text-muted">
            This is the email of your sign-in account.
          </p>
        </div>

        <p className="rounded-xl border-2 border-border-soft bg-page-cream px-4 py-3 text-sm leading-relaxed text-text-primary">
          Once you are approved, edit your profile to tell us more about you such as your phone
          number, emergency contacts, and social media links.
        </p>

        <div>
          <label htmlFor="reason" className="block text-sm font-semibold text-brand-deep mb-2">
            Reason for access <span className="font-normal text-text-muted">(required)</span>
          </label>
          <select
            id="reason"
            ref={reasonRef}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            aria-invalid={!!fieldErrors.reason}
            aria-describedby={fieldErrors.reason ? 'reason-error' : undefined}
            className={fieldClass(!!fieldErrors.reason)}
          >
            <option value="">Choose a reason</option>
            {ACCESS_REASONS.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          {fieldErrors.reason && (
            <p id="reason-error" className="mt-2 text-sm font-medium text-error">
              {fieldErrors.reason}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="otherDetails" className="block text-sm font-semibold text-brand-deep mb-2">
            Other details <span className="font-normal text-text-muted">{reason === 'Other' ? '(required)' : '(optional)'}</span>
          </label>
          <textarea
            id="otherDetails"
            ref={otherDetailsRef}
            value={otherDetails}
            onChange={(event) => setOtherDetails(event.target.value)}
            maxLength={2000}
            rows={3}
            aria-invalid={!!fieldErrors.otherDetails}
            aria-describedby={fieldErrors.otherDetails ? 'other-details-error' : undefined}
            className={fieldClass(!!fieldErrors.otherDetails)}
          />
          {fieldErrors.otherDetails && <p id="other-details-error" className="mt-2 text-sm font-medium text-error">{fieldErrors.otherDetails}</p>}
        </div>

        <fieldset className="space-y-3">
          <legend className="block text-sm font-semibold text-brand-deep mb-2">
            Access terms <span className="font-normal text-text-muted">(both required)</span>
          </legend>

          <label htmlFor="termOne" className="flex items-start gap-3 rounded-xl border-2 border-border-soft p-4 cursor-pointer hover:border-brand-sage">
            <input
              id="termOne"
              ref={termOneRef}
              type="checkbox"
              checked={acceptedTermOne}
              onChange={(event) => {
                setUseSignupConsent(false);
                setAcceptedTermOne(event.target.checked);
              }}
              aria-invalid={!!fieldErrors.terms}
              aria-describedby={fieldErrors.terms ? 'terms-error' : undefined}
              className="mt-1 h-5 w-5 flex-shrink-0 accent-brand-primary"
            />
            <span className="text-sm leading-relaxed text-text-primary">{activeTerms.termOne}</span>
          </label>

          <label htmlFor="termTwo" className="flex items-start gap-3 rounded-xl border-2 border-border-soft p-4 cursor-pointer hover:border-brand-sage">
            <input
              id="termTwo"
              type="checkbox"
              checked={acceptedTermTwo}
              onChange={(event) => {
                setUseSignupConsent(false);
                setAcceptedTermTwo(event.target.checked);
              }}
              aria-invalid={!!fieldErrors.terms}
              className="mt-1 h-5 w-5 flex-shrink-0 accent-brand-primary"
            />
            <span className="text-sm leading-relaxed text-text-primary">{activeTerms.termTwo}</span>
          </label>

          {fieldErrors.terms && (
            <p id="terms-error" className="text-sm font-medium text-error">
              {fieldErrors.terms}
            </p>
          )}

          <p className="text-sm text-text-muted">
            Read the full <a href="/terms" target="_blank" rel="noreferrer" className="font-semibold text-brand-primary underline">Terms and Conditions</a>.
          </p>
        </fieldset>

        <button
          type="submit"
          disabled={busy}
          className="w-full classic-action-gradient hover:from-brand-deep hover:to-brand-primary text-white font-bold py-4 px-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
        >
          {busy ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              <span>Sending your request...</span>
            </>
          ) : (
            <span>Send access request</span>
          )}
        </button>
      </form>

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={() => { void signOut(); }}
          className="text-sm font-semibold text-text-muted underline hover:text-brand-deep"
        >
          Sign out
        </button>
        {signOutError && (
          <p role="alert" className="mt-2 text-sm font-medium text-error">{signOutError}</p>
        )}
      </div>
    </Card>
  );
}
