'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, Check, Copy, KeyRound, Loader2 } from 'lucide-react';
import { api } from '@/lib/api/v1/client';
import type { ApiToken, CreatedApiToken } from '@/lib/api/v1/types';
import { useApi } from '@/app/v2/_lib/useApi';
import {
  btn,
  card,
  EmptyState,
  ErrorState,
  Field,
  fieldAria,
  inputCls,
  ListSkeleton,
  PageHeader,
  SectionTitle,
  tabBarPadding,
} from '@/app/v2/_components/flows/ui';
import { Confirm, errMsg, toast, useIsAdmin } from './shared';

const NAME_MAX = 100;
const DEFAULT_DAYS = 90;
// The server allows 366 days; one year is the limit the page promises.
const MAX_DAYS = 365;

// The server counts days in Edmonton time, so the page does too, whatever the device clock says.
const edmontonDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton' });
const expiryDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton', dateStyle: 'medium' });

/** A calendar date n days from today in Edmonton, as YYYY-MM-DD. */
function daysFromToday(days: number) {
  const date = new Date(`${edmontonDate.format(new Date())}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

type Status = 'Active' | 'Expired' | 'Revoked';
const STATUS_INK: Record<Status, string> = {
  Active: 'var(--st-recent-ink)',
  Expired: 'var(--st-due-ink)',
  Revoked: 'var(--clay-ink)',
};
const tokenStatus = (token: ApiToken): Status =>
  token.revokedAt ? 'Revoked' : new Date(token.expiresAt).getTime() <= Date.now() ? 'Expired' : 'Active';

/** /v2/admin/api-tokens: personal access tokens that let an outside group read SAPAA data (US 6.0.2). */
export default function ApiTokensView() {
  const isAdmin = useIsAdmin();
  const me = useApi('me', api.me);
  const tokens = useApi(isAdmin ? 'admin:api-tokens' : null, api.apiTokens);
  const [created, setCreated] = useState<CreatedApiToken | null>(null);
  const [revoking, setRevoking] = useState<ApiToken | null>(null);

  if (me.data && !isAdmin)
    return (
      <main className="mx-auto max-w-md px-5 pt-24 text-center" style={tabBarPadding}>
        <EmptyState title="Only admins manage API tokens" body="Ask a SAPAA admin if you need data access for an outside group.">
          <Link href="/v2/me" className={btn.secondary}>
            Back to your profile
          </Link>
        </EmptyState>
      </main>
    );

  return (
    <>
      <PageHeader
        eyebrow={me.data ? 'Admin' : me.error ? null : undefined}
        title="API tokens"
        sub="Read-only data access for outside groups"
        back={
          <Link href="/v2/manage" aria-label="Back to manage" className={`${btn.onPhoto} -ml-1`}>
            <ArrowLeft size={22} aria-hidden />
          </Link>
        }
      />

      <main className="mx-auto max-w-3xl px-4 pt-4 md:px-8" style={tabBarPadding}>
        {isAdmin && (
          <>
            <NewTokenForm
              onCreating={() => setCreated(null)}
              onCreated={(result) => {
                setCreated(result);
                tokens.refetch();
              }}
            />
            <TokenOnce created={created} />

            <section className="mt-8" aria-labelledby="api-token-list">
              <SectionTitle id="api-token-list">Your tokens</SectionTitle>
              <div className="mt-2">
                {tokens.error ? (
                  <ErrorState title="Tokens didn’t load" error={tokens.error} onRetry={tokens.refetch} />
                ) : !tokens.data ? (
                  <ListSkeleton label="Loading tokens" rows={3} />
                ) : tokens.data.length === 0 ? (
                  <EmptyState
                    icon={<KeyRound size={22} />}
                    title="No tokens yet"
                    body="Create one above and give it to the group that needs to read SAPAA data."
                  />
                ) : (
                  <ul className={`${card} divide-y divide-[var(--line)] overflow-hidden`}>
                    {tokens.data.map((token) => (
                      <TokenRow key={token.id} token={token} onRevoke={() => setRevoking(token)} />
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {revoking && (
        <RevokeConfirm
          token={revoking}
          onClose={() => setRevoking(null)}
          onRevoked={() => {
            setRevoking(null);
            toast(`${revoking.name} revoked.`);
            tokens.refetch();
          }}
        />
      )}
    </>
  );
}

/* ---------- create ---------- */

function NewTokenForm({ onCreating, onCreated }: { onCreating: () => void; onCreated: (created: CreatedApiToken) => void }) {
  const [name, setName] = useState('');
  const [expiresAt, setExpiresAt] = useState(() => daysFromToday(DEFAULT_DAYS));
  const [errors, setErrors] = useState<{ name?: string; expiresAt?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const min = daysFromToday(1);
  const max = daysFromToday(MAX_DAYS);

  const submit = async () => {
    const next = {
      name: !name.trim() ? 'Give the token a name.' : undefined,
      expiresAt: !expiresAt || expiresAt < min || expiresAt > max ? 'Pick an expiry date within the next year.' : undefined,
    };
    setErrors(next);
    setServerError(null);
    const first = (['name', 'expiresAt'] as const).find((key) => next[key]);
    if (first) return document.getElementById(`api-token-${first}`)?.focus();
    onCreating();
    setBusy(true);
    try {
      onCreated(await api.createApiToken({ name: name.trim(), expiresAt }));
      setName('');
    } catch (error) {
      setServerError(errMsg(error, 'The token was not created. Try again.'));
    }
    setBusy(false);
  };

  return (
    <form
      noValidate
      aria-labelledby="api-token-new"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className={`${card} flex flex-col gap-5 p-5`}
    >
      <div>
        <SectionTitle id="api-token-new">New token</SectionTitle>
        <p className="mt-1 text-[15px] text-[var(--ink-2)]">
          A token lets a group read SAPAA data. It can not change anything and it can not read account pages.
        </p>
      </div>
      <Field id="api-token-name" label="Name" required hint="Who the token is for, for example “Visualization group”." error={errors.name} counter={`${name.length}/${NAME_MAX}`}>
        <input
          {...fieldAria('api-token-name', errors.name, true)}
          type="text"
          autoComplete="off"
          maxLength={NAME_MAX}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={busy}
          className={`${inputCls} h-12`}
        />
      </Field>
      <Field
        id="api-token-expiresAt"
        label="Expires on"
        required
        hint="The token stops working at the end of this day. The latest date is one year from today."
        error={errors.expiresAt}
      >
        <input
          {...fieldAria('api-token-expiresAt', errors.expiresAt, true)}
          type="date"
          min={min}
          max={max}
          value={expiresAt}
          onChange={(event) => setExpiresAt(event.target.value)}
          disabled={busy}
          className={`${inputCls} h-12`}
        />
      </Field>
      <div aria-live="polite">
        {serverError && (
          <p role="alert" className="text-[15px] font-semibold text-[var(--clay-ink)]">
            {serverError}
          </p>
        )}
      </div>
      <button type="submit" disabled={busy} className={`${btn.primary} w-full md:w-auto md:self-start`}>
        {busy && <Loader2 size={18} aria-hidden className="animate-spin" />}
        Create token
      </button>
    </form>
  );
}

/** The one place the token text exists. It lives in this component's state only, so leaving the page or creating another removes it. */
function TokenOnce({ created }: { created: CreatedApiToken | null }) {
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null);
  const [shown, setShown] = useState(created);
  // A new token resets the Copy button. Adjusting state while rendering is the React way to do this.
  if (shown !== created) {
    setShown(created);
    setCopied(null);
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(created!.token);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  };

  return (
    <div aria-live="polite" className={created ? 'mt-4' : undefined}>
      {created && (
        <section aria-labelledby="api-token-once" className={`${card} border-[var(--forest)] p-5`}>
          <SectionTitle id="api-token-once">{`Copy the token for ${created.apiToken.name}`}</SectionTitle>
          <p className="mt-1 text-[15px] font-semibold text-[var(--st-due-ink)]">
            This is the only time the token is shown. SAPAA does not keep a copy. It disappears when you leave this page or create another token.
          </p>
          <code
            data-testid="api-token-value"
            className="num mt-3 block rounded-[var(--radius-m)] bg-[var(--bg-sunken)] p-3 text-[15px] break-all select-all"
          >
            {created.token}
          </code>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => void copy()} className={btn.secondary}>
              {copied === 'yes' ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
              {copied === 'yes' ? 'Copied' : 'Copy'}
            </button>
            {copied === 'failed' && (
              <p role="alert" className="text-[15px] font-semibold text-[var(--clay-ink)]">
                The browser did not copy it. Select the token and copy it by hand.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

/* ---------- list and revoke ---------- */

function TokenRow({ token, onRevoke }: { token: ApiToken; onRevoke: () => void }) {
  const status = tokenStatus(token);
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{token.name}</p>
        <p className="text-sm text-[var(--ink-2)]">
          Expires {expiryDate.format(new Date(token.expiresAt))} (Edmonton) · {token.lastUsedAt ? `Last used ${formatDateTime(token.lastUsedAt)}` : 'Never used'}
        </p>
      </div>
      <span
        className="shrink-0 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-[13px] font-semibold"
        style={{ color: STATUS_INK[status] }}
      >
        {status}
      </span>
      {status === 'Active' && (
        <button type="button" onClick={onRevoke} aria-label={`Revoke ${token.name}`} className={`${btn.secondary} min-h-11 shrink-0 px-4 text-[15px]`}>
          Revoke
        </button>
      )}
    </li>
  );
}

function RevokeConfirm({ token, onClose, onRevoked }: { token: ApiToken; onClose: () => void; onRevoked: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const revoke = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.revokeApiToken(token.id);
      onRevoked();
    } catch (failure) {
      setError(errMsg(failure, 'The token was not revoked. Try again.'));
      setBusy(false);
    }
  };

  return (
    <Confirm
      open
      onClose={onClose}
      title={`Revoke ${token.name}?`}
      description="Anything that uses this token stops working at once. This cannot be undone."
      confirmLabel={busy ? 'Revoking' : 'Revoke token'}
      busy={busy}
      error={error}
      onConfirm={() => void revoke()}
    />
  );
}
