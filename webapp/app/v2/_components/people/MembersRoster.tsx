'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, Mail, Phone, UsersRound } from 'lucide-react';
import { GROUPS_ENABLED } from '@/lib/membershipFeatures';
import type { RosterEntry } from '@/lib/personTypes';
import { listRoster } from '@/utils/person-actions';
import { useApi } from '@/app/v2/_lib/useApi';
import { btn, card, chip, EmptyState, ErrorState, PageHeader, SearchField, tabBarPadding } from '@/app/v2/_components/flows/ui';
import { HEADING } from '@/app/v2/_components/sites/ui';
import { plural } from '@/app/v2/_components/admin/shared';
import { Avatar, LevelChip, levelLabel, TYPE_LABEL, TypeBadge } from './bits';
import { CustomFieldValueText } from './CustomFields';

/* US 1.0.7 (Alberta Societies Act, F016): the members roster every approved member may read. Every listed member's
   emails and phones show (1.0.7 FA-7: the Societies Act asks for them); address and emergency contact never do. */

const levelOf = (m: RosterEntry) => m.levelName ?? levelLabel({ type: m.membershipType, levelName: null }) ?? '';
const matches = (m: RosterEntry, term: string) =>
  !term ||
  [m.displayName, m.memberNo, m.pronouns, m.biography, TYPE_LABEL[m.personType], levelOf(m), ...m.contact.emails, ...m.contact.phones, ...(GROUPS_ENABLED ? (m.groups ?? []).map((g) => g.name) : []), ...(m.fields ?? []).map((f) => String(f.value ?? ''))]
    .some((v) => (v ?? '').toLowerCase().includes(term));

export default function MembersRoster() {
  // ponytail: the whole roster is read once and searched here; pass the query to listRoster if it grows past a few thousand.
  const roster = useApi('roster', () => listRoster());
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const term = q.trim().toLowerCase();
  const groupNames = GROUPS_ENABLED ? [...new Set((roster.data ?? []).flatMap((m) => (m.groups ?? []).map((g) => g.name)))].sort((a, b) => a.localeCompare(b)) : [];
  const list = (roster.data ?? []).filter((m) => matches(m, term) && (!group || (m.groups ?? []).some((g) => g.name === group)));

  return (
    <>
      <PageHeader
        eyebrow="Members"
        title="Members roster"
        sub={roster.data ? `${plural(roster.data.length, 'member')}. Every approved member can read this list.` : 'Every approved member can read this list.'}
        wide
        back={
          <Link href="/v2/me" aria-label="Back to your profile" className={`${btn.onPhoto} -ml-1`}>
            <ArrowLeft size={22} aria-hidden />
          </Link>
        }
      >
        <SearchField label="Search members" placeholder="Name, email, phone or interests" value={q} onChange={setQ} />
      </PageHeader>

      <main className="mx-auto max-w-6xl px-4 pt-4 md:px-8" style={tabBarPadding}>
        {groupNames.length > 0 && (
          <div role="group" aria-label="Filter by group" className="mb-4 flex flex-wrap gap-2">
            <button type="button" aria-pressed={group === ''} onClick={() => setGroup('')} className={chip(group === '')}>
              All members
            </button>
            {groupNames.map((g) => (
              <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(group === g ? '' : g)} className={chip(group === g)}>
                {g}
              </button>
            ))}
          </div>
        )}
        {roster.error ? (
          <ErrorState title="The roster did not load" error={roster.error} onRetry={roster.refetch} />
        ) : !roster.data ? (
          <div aria-busy="true" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <span className="sr-only" role="status">
              Loading members
            </span>
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className={`${card} flex animate-pulse gap-3 p-4`}>
                <div className="size-14 shrink-0 rounded-full bg-[var(--bg-sunken)]" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/3 rounded bg-[var(--bg-sunken)]" />
                  <div className="h-3 w-1/3 rounded bg-[var(--bg-sunken)]" />
                  <div className="h-3 w-full rounded bg-[var(--bg-sunken)]" />
                </div>
              </div>
            ))}
          </div>
        ) : list.length === 0 ? (
          <EmptyState
            icon={<UsersRound size={22} />}
            title={term ? `No member matches “${q.trim()}”` : group ? `No one is in ${group}` : 'No members on the roster yet'}
            body={term ? 'Try a name or a member number.' : group ? 'Choose All members to see everyone.' : 'Members appear here once an admin records their membership.'}
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((m) => (
              <li key={m.id}>
                <MemberCardItem m={m} />
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}

function MemberCardItem({ m }: { m: RosterEntry }) {
  return (
    <article aria-label={m.displayName} className={`${card} flex h-full flex-col gap-3 p-4`}>
      <div className="flex items-start gap-3">
        <Avatar name={m.displayName} url={m.photoUrl} size={56} />
        <div className="min-w-0 flex-1">
          <h2 style={HEADING} className="text-[17px] leading-snug font-bold break-words">
            {m.displayName}
          </h2>
          <p className="num font-mono text-[13px] text-[var(--ink-2)]">{m.memberNo}</p>
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <TypeBadge type={m.personType} />
            {levelOf(m) &&
              (m.levelColour ? <LevelChip name={levelOf(m)} colour={m.levelColour} /> : <span className="text-xs font-semibold text-[var(--ink-2)]">{levelOf(m)}</span>)}
          </p>
        </div>
      </div>
      {m.pronouns && <p className="text-sm font-semibold text-[var(--ink-2)]">{m.pronouns}</p>}
      {m.biography && <p className="line-clamp-4 text-[15px] leading-snug">{m.biography}</p>}
      {GROUPS_ENABLED && m.groups && m.groups.length > 0 && (
        <ul aria-label={`Groups of ${m.displayName}`} className="flex flex-wrap gap-1.5">
          {m.groups.map((g) => (
            <li key={g.name} className="rounded-full bg-[var(--bg-sunken)] px-2.5 py-0.5 text-xs font-semibold">
              {g.name}
              {g.role && <span className="font-normal text-[var(--ink-2)]"> · {g.role}</span>}
            </li>
          ))}
        </ul>
      )}
      {m.fields && m.fields.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[15px]">
          {m.fields.map((f) => (
            <div key={f.key} className="contents">
              <dt className="text-[var(--ink-2)]">{f.label}</dt>
              <dd className="break-words">
                <CustomFieldValueText type={f.type} value={f.value} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-auto border-t border-[var(--line)] pt-3 text-[15px]">
        {m.contact.emails.length > 0 || m.contact.phones.length > 0 ? (
          <ul aria-label={`Contact for ${m.displayName}`} className="flex flex-col gap-1">
            {m.contact.emails.map((e) => (
              <li key={e} className="flex items-center gap-2">
                <Mail size={15} aria-hidden className="shrink-0 text-[var(--ink-2)]" />
                <a href={`mailto:${e}`} className="min-w-0 break-all font-semibold underline underline-offset-2">
                  {e}
                </a>
              </li>
            ))}
            {m.contact.phones.map((p) => (
              <li key={p} className="flex items-center gap-2">
                <Phone size={15} aria-hidden className="shrink-0 text-[var(--ink-2)]" />
                <a href={`tel:${p.replace(/[^\d+]/g, '')}`} className="font-semibold underline underline-offset-2">
                  {p}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--ink-2)]">No email or phone on file</p>
        )}
      </div>
    </article>
  );
}
