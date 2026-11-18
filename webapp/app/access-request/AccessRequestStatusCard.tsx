'use client';

import { useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, Clock, Leaf, XCircle } from 'lucide-react';
import { useSignOut } from '@/hooks/useSignOut';
import type { AccessRequestStatus } from '@/lib/accessRequestStatus';
import { formatDate } from '@/lib/dates';

export function AccessRequestCard({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen classic-page-gradient px-4 py-12">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-brand-deep rounded-lg flex items-center justify-center">
            <Leaf className="w-6 h-6 text-brand-sage" strokeWidth={2.5} aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs font-semibold tracking-[0.15em] uppercase text-brand-primary">SAPAA</div>
            <div className="text-sm text-text-muted">Stewards helping stewards</div>
          </div>
        </div>
        <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8">{children}</div>
        <p className="text-center text-xs text-text-muted mt-6">
          Stewards of Alberta&apos;s Protected Areas Association · Alberta, Canada
        </p>
      </div>
    </div>
  );
}

const messages = {
  awaiting: {
    heading: 'Awaiting Admin Approval',
    detail: 'Your account has been created successfully, but an administrator needs to review and approve your access before you can use the application.',
    icon: Clock,
    iconStyle: 'bg-warning-surface-soft text-warning',
  },
  pending: {
    heading: 'Your request is waiting for review',
    detail: 'An administrator will review your request. You cannot use the application until it is approved.',
    icon: Clock,
    iconStyle: 'bg-warning-surface-soft text-warning',
  },
  rejected: {
    heading: 'Your request was rejected',
    detail: 'An administrator rejected your access request. Contact SAPAA if you think this is a mistake.',
    icon: XCircle,
    iconStyle: 'bg-error-surface text-error',
  },
  approved: {
    heading: 'Your request was approved',
    detail: 'Your application access is still being set up. Check your status again shortly.',
    icon: CheckCircle,
    iconStyle: 'bg-border-soft text-success',
  },
  unavailable: {
    heading: 'Your request status could not load',
    detail: 'Check your status again in a moment.',
    icon: XCircle,
    iconStyle: 'bg-error-surface text-error',
  },
};

export default function AccessRequestStatusCard({
  request,
  statusUnavailable = false,
  accountApproval = false,
}: {
  request: AccessRequestStatus | null;
  statusUnavailable?: boolean;
  accountApproval?: boolean;
}) {
  const router = useRouter();
  const { signOut, error: signOutError } = useSignOut(() => router.push('/login'));
  const [checkingStatus, startStatusCheck] = useTransition();
  const status = request?.status ?? 'awaiting';
  const displayStatus = statusUnavailable
    ? 'unavailable'
    : accountApproval && status === 'pending' ? 'awaiting' : status;
  const message = messages[displayStatus];
  const { icon: StatusIcon } = message;
  const date = statusUnavailable ? '' : formatDate(request?.createdAt, 'long', { missingLabel: '' });

  return (
    <AccessRequestCard>
      <div className="text-center">
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${message.iconStyle}`}>
          <StatusIcon className="w-8 h-8" aria-hidden="true" />
        </div>
        <div aria-live="polite">
          <h1 className="text-3xl font-bold text-brand-deep mb-3">{message.heading}</h1>
          <p className="text-text-muted leading-relaxed mb-2">{message.detail}</p>
          {displayStatus === 'awaiting' && (
            <p className="text-sm text-text-muted mb-6">
              You&apos;ll receive an email notification once you&apos;ve been approved. This typically happens within 24 hours.
            </p>
          )}
        </div>
        {date && (
          <p className="text-sm text-text-muted mb-6">
            {request?.status === 'pending' ? 'Request sent' : 'Request recorded'}: {date}
          </p>
        )}
        <div className="mt-4 space-y-3">
          <button
            type="button"
            onClick={() => startStatusCheck(() => router.refresh())}
            disabled={checkingStatus}
            className="w-full rounded-xl bg-brand-deep px-4 py-3 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            {checkingStatus ? 'Checking status…' : 'Check status'}
          </button>
          <button
            type="button"
            onClick={() => { void signOut(); }}
            className="w-full rounded-xl border border-brand-primary px-4 py-3 font-bold text-brand-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            Sign out
          </button>
          {signOutError && <p role="alert" className="text-sm font-medium text-error">{signOutError}</p>}
        </div>
      </div>
    </AccessRequestCard>
  );
}
