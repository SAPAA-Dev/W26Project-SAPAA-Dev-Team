'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signup, resendConfirmation, signInWithGoogle, signInWithMicrosoft } from '@/services/auth';
import { ACCESS_REASONS, isAccessReason } from '@/lib/accessRequestReasons';
import { Mail, Lock, Loader2, CheckCircle, Eye, EyeOff, Leaf, ShieldCheck } from 'lucide-react';
import { Smartphone, History } from "lucide-react";
import Image from 'next/image';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [fullName, setFullName] = useState('');
  const [reason, setReason] = useState('');
  const [otherDetails, setOtherDetails] = useState('');
  const [acceptedTermOne, setAcceptedTermOne] = useState(false);
  const [acceptedTermTwo, setAcceptedTermTwo] = useState(false);
  const [terms, setTerms] = useState<{ version: number; termOne: string; termTwo: string } | null>(null);
  const [termsUnavailable, setTermsUnavailable] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ fullName?: string; reason?: string; otherDetails?: string }>({});

  const fullNameRef = useRef<HTMLInputElement>(null);
  const reasonRef = useRef<HTMLSelectElement>(null);
  const otherDetailsRef = useRef<HTMLTextAreaElement>(null);
  const [termsReload, setTermsReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/access-terms', { cache: 'no-store' })
      .then(async (response) => {
        const data: unknown = await response.json().catch(() => null);
        if (cancelled) return;
        if (response.ok && data && typeof data === 'object' && 'version' in data && 'terms' in data
          && Number.isSafeInteger(data.version) && (data.version as number) > 0
          && Array.isArray(data.terms) && data.terms.length === 2
          && data.terms.every((term) => typeof term === 'string' && term.trim())) {
          setTerms({ version: data.version as number, termOne: data.terms[0], termTwo: data.terms[1] });
        } else {
          setTermsUnavailable(true);
        }
      })
      .catch(() => {
        if (!cancelled) setTermsUnavailable(true);
      });
    return () => {
      cancelled = true;
    };
  }, [termsReload]);

  const getPasswordStrength = (pass: string) => {
    let strength = 0;
    if (pass.length >= 6) strength++;
    if (pass.length >= 8) strength++;
    if (/[a-z]/.test(pass) && /[A-Z]/.test(pass)) strength++;
    if (/\d/.test(pass)) strength++;
    if (/[^a-zA-Z0-9]/.test(pass)) strength++;
    return Math.min(strength, 4);
  };

  const passwordStrength = password ? getPasswordStrength(password) : 0;
  const strengthColors = ['var(--error)', 'var(--strength-fair)', 'var(--accent-gold)', 'var(--success)'];
  const strengthTextColors = ['var(--error)', 'var(--warning-ink)', 'var(--brand-primary)', 'var(--success)'];
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong'];

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors: typeof fieldErrors = {};
    if (!fullName.trim()) errors.fullName = 'Enter your full name.';
    if (!isAccessReason(reason)) errors.reason = 'Choose a reason for access.';
    if (reason === 'Other' && !otherDetails.trim()) errors.otherDetails = 'Enter other details for your reason for access.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setErr('Check the highlighted fields and try again.');
      if (errors.fullName) fullNameRef.current?.focus();
      else if (errors.reason) reasonRef.current?.focus();
      else otherDetailsRef.current?.focus();
      return;
    }

    if (!terms || !acceptedTermOne || !acceptedTermTwo) {
      setErr('Accept both terms to continue.');
      return;
    }

    if (password !== confirmPassword) {
      setErr('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setErr('Password must be at least 6 characters');
      return;
    }

    setBusy(true);
    setErr(null);
    const res = await signup(email.trim(), password, {
      fullName: fullName.trim(),
      reason,
      otherDetails: otherDetails.trim(),
      termsVersion: terms.version,
      acceptedTermOne,
      acceptedTermTwo,
    });
    setBusy(false);

    if (res.success) {
      if (res.needsConfirmation) {
        setShowEmailDialog(true);
      } else {
        router.push('/sites');
      }
    } else {
      if (res.code === 'TERMS_CHANGED') {
        setAcceptedTermOne(false);
        setAcceptedTermTwo(false);
        setTerms(null);
        setTermsReload((attempt) => attempt + 1);
      }
      setErr(res.error || 'Signup failed');
    }
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setErr(null);
    const res = await signInWithGoogle();
    if (!res.success) {
      setErr(res.error || 'Google sign in failed');
      setBusy(false);
    }
  };

  const handleMicrosoftSignIn = async () => {
    setBusy(true);
    setErr(null);
    const res = await signInWithMicrosoft();
    if (!res.success) {
      setErr(res.error || 'Microsoft sign in failed');
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen classic-page-gradient">
      <div className="grid lg:grid-cols-2 min-h-screen">
        {/* Left panel */}
        <div className="hidden lg:flex flex-col justify-between relative overflow-hidden bg-gradient-to-br from-brand-deep via-brand-primary to-brand-deep text-page-cream px-12 xl:px-16 py-12">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-primary rounded-full blur-3xl opacity-20 -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-brand-sage rounded-full blur-3xl opacity-10 translate-y-1/2 -translate-x-1/2" />
          
          <div className="relative z-10">
          <div className="mb-8">
              <Image 
                src="/images/sapaa-full-white.png" 
                alt="SAPAA - Stewards helping stewards"
                width={200}
                height={200}
                priority
                className="h-auto w-48"
              />
              <div className="text-sm font-medium text-page-cream">
                  Stewards helping stewards
                </div>
            </div>

            <h1 className="text-5xl font-bold leading-tight mb-6">
              Protect Alberta&apos;s
              <span className="block text-on-brand mt-2">
                Natural Heritage
              </span>
            </h1>

            <p className="text-lg leading-relaxed text-border-soft max-w-lg">
              Join a community of dedicated stewards tracking and preserving Alberta&apos;s protected areas. 
              Create an account to view SAPAA site inspections and naturalness scores.
            </p>
          </div>

          <div className="relative z-10 space-y-6">
          <div className="flex items-start gap-4 group">
          <div className="mt-1 w-10 h-10 rounded-lg bg-brand-primary flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
            <Smartphone className="w-5 h-5 text-brand-sage" />
          </div>
          <div>
            <h3 className="font-semibold text-lg mb-1">Site inspections in your browser</h3>
            <p className="text-border-soft leading-relaxed">
              Apply for access to file site inspection reports and view inspection data in your browser.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-4 group">
          <div className="mt-1 w-10 h-10 rounded-lg bg-brand-primary flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
            <History className="w-5 h-5 text-brand-sage" />
          </div>
          <div>
            <h3 className="font-semibold text-lg mb-1">Explore Site History</h3>
            <p className="text-border-soft leading-relaxed">
              Browse past visits, notes, and naturalness scores to see how conditions have changed.
            </p>
          </div>
        </div>

          </div>

          <div className="relative z-10 text-sm text-on-brand">
            Stewards of Alberta&apos;s Protected Areas Association · Alberta, Canada
          </div>
        </div>

        {/* Right panel */}
        <div className="flex items-center justify-center px-6 sm:px-8 lg:px-12 py-12">
          <div className="w-full max-w-md">
            <div className="lg:hidden flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-brand-deep rounded-lg flex items-center justify-center">
                <Leaf className="w-6 h-6 text-brand-sage" strokeWidth={2.5} />
              </div>
              <div>
                <div className="text-xs font-semibold tracking-[0.15em] uppercase text-brand-primary">
                  SAPAA
                </div>
              </div>
            </div>

            <div className="mb-8">
              <h1 className="text-4xl font-bold text-brand-deep mb-3">
                Create Account
              </h1>
              <p className="text-lg text-text-muted">
                Join the community of Alberta&apos;s environmental stewards.
              </p>
            </div>

            <div className="space-y-3 mb-6">
              <button
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="w-full flex items-center justify-center gap-3 px-5 py-4 border-2 border-border-soft rounded-2xl bg-white hover:bg-page-cream hover:border-brand-sage transition-all disabled:opacity-50 disabled:cursor-not-allowed group shadow-sm hover:shadow-md"
              >
                <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                  <path fill="var(--google-blue)" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="var(--google-green)" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="var(--google-yellow)" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="var(--google-red)" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <span className="text-text-primary font-medium group-hover:text-brand-deep">
                  Continue with Google
                </span>
              </button>

              <button
                onClick={handleMicrosoftSignIn}
                disabled={busy}
                className="w-full flex items-center justify-center gap-3 px-5 py-4 border-2 border-border-soft rounded-2xl bg-white hover:bg-page-cream hover:border-brand-sage transition-all disabled:opacity-50 disabled:cursor-not-allowed group shadow-sm hover:shadow-md"
              >
                <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 23 23">
                  <path fill="var(--microsoft-surface)" d="M0 0h23v23H0z"/>
                  <path fill="var(--microsoft-red)" d="M1 1h10v10H1z"/>
                  <path fill="var(--microsoft-green)" d="M12 1h10v10H12z"/>
                  <path fill="var(--microsoft-blue)" d="M1 12h10v10H1z"/>
                  <path fill="var(--microsoft-yellow)" d="M12 12h10v10H12z"/>
                </svg>
                <span className="text-text-primary font-medium group-hover:text-brand-deep">
                  Continue with Microsoft
                </span>
              </button>
            </div>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t-2 border-border-soft" />
              </div>
              <div className="relative flex justify-center">
                <span className="px-4 bg-page-cream text-sm font-medium text-text-muted">
                  Or sign up with email
                </span>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label htmlFor="fullName" className="block text-sm font-semibold text-brand-deep mb-2">
                  Full name <span className="font-normal text-text-muted">(required)</span>
                </label>
                <input
                  id="fullName"
                  ref={fullNameRef}
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  maxLength={200}
                  autoComplete="name"
                  aria-invalid={!!fieldErrors.fullName}
                  aria-describedby={fieldErrors.fullName ? 'fullName-error' : undefined}
                  className={`block w-full rounded-xl border-2 bg-white px-4 py-3.5 text-text-primary placeholder:text-text-muted classic-field-focus focus:border-transparent transition-all ${fieldErrors.fullName ? 'border-error' : 'border-input-border-strong'}`}
                />
                {fieldErrors.fullName && (
                  <p id="fullName-error" className="mt-2 text-sm font-medium text-error">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-brand-deep mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 pl-4 flex items-center">
                    <Mail className="h-5 w-5 text-text-muted" />
                  </div>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (err) setErr(null);
                    }}
                    className="block w-full rounded-xl border-2 border-input-border-strong bg-white pl-11 pr-4 py-3.5 text-text-primary placeholder:text-text-muted classic-field-focus focus:border-transparent transition-all"
                    placeholder="your.email@example.com"
                    required
                  />
                </div>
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
                  onChange={(e) => setReason(e.target.value)}
                  aria-invalid={!!fieldErrors.reason}
                  aria-describedby={fieldErrors.reason ? 'reason-error' : undefined}
                  className={`block w-full rounded-xl border-2 bg-white px-4 py-3.5 text-text-primary classic-field-focus focus:border-transparent transition-all ${fieldErrors.reason ? 'border-error' : 'border-input-border-strong'}`}
                >
                  <option value="">Choose a reason</option>
                  {ACCESS_REASONS.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
                {fieldErrors.reason && (
                  <p id="reason-error" className="mt-2 text-sm font-medium text-error">{fieldErrors.reason}</p>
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
                  onChange={(e) => setOtherDetails(e.target.value)}
                  maxLength={2000}
                  rows={3}
                  aria-invalid={!!fieldErrors.otherDetails}
                  aria-describedby={fieldErrors.otherDetails ? 'other-details-error' : undefined}
                  className={`block w-full rounded-xl border-2 bg-white px-4 py-3.5 text-text-primary placeholder:text-text-muted classic-field-focus focus:border-transparent transition-all ${fieldErrors.otherDetails ? 'border-error' : 'border-input-border-strong'}`}
                />
                {fieldErrors.otherDetails && (
                  <p id="other-details-error" className="mt-2 text-sm font-medium text-error">{fieldErrors.otherDetails}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-brand-deep mb-2">
                  Password
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 pl-4 flex items-center">
                    <Lock className="h-5 w-5 text-text-muted" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (err) setErr(null);
                    }}
                    className="block w-full rounded-xl border-2 border-input-border-strong bg-white pl-11 pr-12 py-3.5 text-text-primary placeholder:text-text-muted classic-field-focus focus:border-transparent transition-all"
                    placeholder="Create a strong password"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center hover:bg-page-cream rounded-r-xl transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5 text-text-muted hover:text-text-primary" />
                    ) : (
                      <Eye className="h-5 w-5 text-text-muted hover:text-text-primary" />
                    )}
                  </button>
                </div>
                {password && passwordStrength > 0 && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-text-muted">Password strength</span>
                      <span
                        className="text-xs font-bold"
                        style={{ color: strengthTextColors[passwordStrength - 1] }}
                      >
                        {strengthLabels[passwordStrength - 1]}
                      </span>
                    </div>
                    <div className="h-2 bg-border-soft rounded-full overflow-hidden">
                      <div
                        className="h-full transition-all duration-300 rounded-full"
                        style={{
                          width: `${(passwordStrength / 4) * 100}%`,
                          backgroundColor: strengthColors[passwordStrength - 1],
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-semibold text-brand-deep mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 pl-4 flex items-center">
                    <Lock className="h-5 w-5 text-text-muted" />
                  </div>
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (err) setErr(null);
                    }}
                    className="block w-full rounded-xl border-2 border-input-border-strong bg-white pl-11 pr-12 py-3.5 text-text-primary placeholder:text-text-muted classic-field-focus focus:border-transparent transition-all"
                    placeholder="Re-enter your password"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide confirmed password" : "Show confirmed password"}
                    aria-pressed={showConfirmPassword}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center hover:bg-page-cream rounded-r-xl transition-colors"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5 text-text-muted hover:text-text-primary" />
                    ) : (
                      <Eye className="h-5 w-5 text-text-muted hover:text-text-primary" />
                    )}
                  </button>
                </div>
              </div>

              <fieldset className="space-y-3">
                <legend className="block text-sm font-semibold text-brand-deep mb-2">
                  Access terms <span className="font-normal text-text-muted">(both required)</span>
                </legend>
                {terms ? (
                  <>
                    <label htmlFor="termOne" className="flex items-start gap-3 rounded-xl border-2 border-border-soft bg-white p-4 cursor-pointer hover:border-brand-sage">
                      <input
                        id="termOne"
                        type="checkbox"
                        checked={acceptedTermOne}
                        onChange={(e) => setAcceptedTermOne(e.target.checked)}
                        className="mt-1 h-5 w-5 flex-shrink-0 accent-brand-primary"
                      />
                      <span className="text-sm leading-relaxed text-text-primary">{terms.termOne}</span>
                    </label>
                    <label htmlFor="termTwo" className="flex items-start gap-3 rounded-xl border-2 border-border-soft bg-white p-4 cursor-pointer hover:border-brand-sage">
                      <input
                        id="termTwo"
                        type="checkbox"
                        checked={acceptedTermTwo}
                        onChange={(e) => setAcceptedTermTwo(e.target.checked)}
                        className="mt-1 h-5 w-5 flex-shrink-0 accent-brand-primary"
                      />
                      <span className="text-sm leading-relaxed text-text-primary">{terms.termTwo}</span>
                    </label>
                  </>
                ) : (
                  <p className="text-sm text-text-muted">
                    {termsUnavailable
                      ? 'SAPAA has not published the access terms. Try again later.'
                      : 'Loading the access terms...'}
                  </p>
                )}
                <p className="text-sm text-text-muted">
                  Read the full <a href="/terms" target="_blank" rel="noreferrer" className="font-semibold text-brand-primary underline">Terms and Conditions</a>.
                </p>
              </fieldset>

              {err && (
                <div role="alert" className="bg-error-surface border-2 border-error text-error px-4 py-3.5 rounded-xl font-medium">
                  {err}
                </div>
              )}

              <button
                onClick={(e) => onSubmit(e)}
                disabled={busy || !terms || !acceptedTermOne || !acceptedTermTwo}
                className="w-full primary-action text-white font-bold py-4 px-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Creating your account...</span>
                  </>
                ) : (
                  <span>Create Account</span>
                )}
              </button>
            </div>

            <div className="mt-8 text-center">
              <p className="text-text-muted">
                Already have an account?{' '}
                <a
                  href="/login"
                  className="font-bold text-brand-primary hover:text-brand-deep underline underline-offset-2 transition-colors"
                >
                  Sign in
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>

      {showEmailDialog && (
        <div className="fixed inset-0 bg-brand-deep/60 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8">

            <div className="flex items-center justify-center mb-7">
              <div className="flex items-center">
                <div className="bg-border-soft rounded-full p-4 z-10">
                  <Mail className="h-8 w-8 text-success" strokeWidth={2} />
                </div>
                <div className="bg-warning-surface-soft rounded-full p-4 -ml-4 shadow-[0_0_0_3px_white]">
                  <ShieldCheck className="h-8 w-8 text-accent-orange" strokeWidth={2} />
                </div>
              </div>
            </div>

            <h2 className="text-3xl font-bold text-brand-deep text-center mb-2">
              One more step to go
            </h2>
            <p className="text-text-muted text-center leading-relaxed mb-6">
              We&apos;ve sent a confirmation link to{' '}
              <span className="font-semibold text-text-primary">{email}</span>.{' '}
              After verifying, your account will be reviewed for access.
            </p>
            <div className="flex flex-col gap-3 mb-7">
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-confirmation-surface border border-confirmation-border">
                <div className="w-7 h-7 rounded-full bg-border-soft flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="h-4 w-4 text-success" strokeWidth={2.5} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">Account created</p>
                  <p className="text-xs text-text-muted">Your details have been saved.</p>
                </div>
              </div>

              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-notice-surface border border-accent-surface">
                <div className="w-7 h-7 rounded-full bg-accent-surface flex items-center justify-center flex-shrink-0 text-xs font-semibold text-warning-ink">
                  2
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">Verify your email</p>
                  <p className="text-xs text-text-muted">Click the link we sent to your inbox.</p>
                </div>
              </div>

              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-notice-surface border border-accent-surface">
                <div className="w-7 h-7 rounded-full bg-accent-surface flex items-center justify-center flex-shrink-0 text-xs font-semibold text-warning-ink">
                  3
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">Admin approval</p>
                  <p className="text-xs text-text-muted">An administrator will review and grant access.</p>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setShowEmailDialog(false);
                router.push('/login');
              }}
              className="w-full primary-action text-white font-bold py-4 px-4 rounded-xl transition-all shadow-lg hover:shadow-xl"
            >
              Go to login
            </button>

            <p className="text-center text-xs text-text-muted mt-4">
              Didn&apos;t receive an email?{' '}
              
              <button className="text-success font-medium hover:underline"
                onClick={async () => {
                  try{
                    await  resendConfirmation(email);
                  } catch (err){
                    console.error(err)
                  }
              }}>
                Resend confirmation
              </button>
            </p>

          </div>
        </div>
      )}
    </div>
  );
}
