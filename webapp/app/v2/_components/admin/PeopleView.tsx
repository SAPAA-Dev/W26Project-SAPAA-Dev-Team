'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useId, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckSquare, ChevronRight, Download, FileUp, Loader2, Plus, ShieldCheck, SlidersHorizontal, TriangleAlert, UserX } from 'lucide-react';
import { api } from '@/lib/api/v1/client';
import { edmontonToday } from '@/lib/dates';
import type { DuplicateSuggestion, MembershipLevel, PersonActionResult, PersonGroup, PersonLogin, PersonSummary, PersonType } from '@/lib/personTypes';
import { GROUPS_ENABLED } from '@/lib/membershipFeatures';
import { exportPeopleCsv, getMembershipDashboard, listGroupMembers, listGroups, listLevels } from '@/utils/membership-actions';
import { exportRosterCsv, findDuplicates, getSuperUserAccess, listPeople } from '@/utils/person-actions';
import { useApi } from '@/app/v2/_lib/useApi';
import { btn, card, chip, EmptyState, ErrorState, inputCls, ListSkeleton, PageHeader, SearchField, SectionTitle, tabBarPadding } from '@/app/v2/_components/flows/ui';
import { downloadFile, plural, toast, Toggle } from './shared';
import { Avatar, levelLabel, MemberLevelChip, MembershipChip, run, STATE_LABEL, STATE_ORDER, TYPE_LABEL, TypeBadge } from '../people/bits';
import { DEFAULT_LEVELS } from '../people/levels';
import { BulkBar } from './people/BulkBar';
import { matches, NO_FILTERS, isFiltering, passes, termsKnown, who, type PeopleFilters } from './people/common';
import { DashboardStrip } from './people/Dashboard';
import { ImportWizard } from './people/ImportWizard';
import { SavedViews } from './people/SavedViews';
import { MergeSheet } from './people/IdentityDialogs';
import { NewPersonSheet } from './people/NewPersonSheet';
import { PersonSheet, type SuperAccess } from './people/PersonSheet';
import { PendingLogins } from './people/PendingLogins';

/* US 1.0.7 (F016): one person per volunteer, family or organization, with a permanent member number. The server
   actions (utils/person-actions.ts) check the admin role again; this page only decides what is drawn.
   The sheets live in ./people: PersonSheet (six tabs), NewPersonSheet, BranchSheet and IdentityDialogs. */

/** /v2/admin/people: people, their member numbers and logins, duplicates, merge and undo, new people and the roster export. */
export default function PeopleView() {
  const router = useRouter();
  const me = useApi('me', api.me);
  const isAdmin = me.data?.role === 'admin';
  const [showMerged, setShowMerged] = useState(false);
  // ponytail: the whole list is read once and searched here; pass the query to listPeople if it grows past a few thousand.
  const people = useApi(isAdmin ? `admin:people:${showMerged ? 'all' : 'active'}` : null, () => listPeople(undefined, showMerged));
  const access = useApi(isAdmin ? 'admin:people-super' : null, getSuperUserAccess);
  const dupes = useApi(isAdmin ? 'admin:people-dupes' : null, findDuplicates);
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState<PeopleFilters>(NO_FILTERS);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [importing, setImporting] = useState(false);
  const dash = useApi(isAdmin ? 'admin:people-dashboard' : null, getMembershipDashboard);
  const levels = useApi(isAdmin ? 'membership:levels:all' : null, () => listLevels(true));
  const groups = useApi(isAdmin && GROUPS_ENABLED ? 'membership:groups' : null, () => listGroups(true));
  const groupMembers = useApi(isAdmin && GROUPS_ENABLED && filters.group ? `membership:group:${filters.group}` : null, () => listGroupMembers(Number(filters.group)));
  // #528: Accounts links here with ?person=<id>, so an admin lands on the editable person sheet.
  const opened = Number(useSearchParams().get('person'));
  const [openId, setOpenId] = useState<number | null>(Number.isInteger(opened) && opened > 0 ? opened : null);
  const [creating, setCreating] = useState(false);
  const [merge, setMerge] = useState<{ survivor: PersonSummary; loser: PersonSummary | null } | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const remember = (e: React.MouseEvent<HTMLElement>) => {
    opener.current = e.currentTarget;
  };
  const backToOpener = () => requestAnimationFrame(() => opener.current?.focus());

  const all = people.data;
  const term = q.trim().toLowerCase();
  const filtering = isFiltering(filters);
  const inGroup = filters.group && groupMembers.data ? new Set(groupMembers.data.map((m) => m.personId)) : null;
  const month = edmontonToday().slice(0, 7);
  const list = (all ?? []).filter((p) => matches(p, term) && passes(p, filters, inGroup, month));
  // 1.0.7 FA-2: only a Super-User merges and manages Super-Users; with none yet, any admin may make the first.
  const active = (all ?? []).filter((p) => !p.mergedInto);
  const superAccess: SuperAccess = access.data ?? { isSuperUser: false, bootstrap: false };
  const toggle = (id: number) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const endSelecting = () => {
    setSelecting(false);
    setSelected([]);
  };

  if (me.data && !isAdmin)
    return (
      <main className="mx-auto max-w-md px-5 pt-24 text-center" style={tabBarPadding}>
        <EmptyState title="Only admins manage people" body="Ask a SAPAA admin if you need to change someone’s access.">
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
        title="People"
        sub={all ? `${plural(all.filter((p) => !p.mergedInto).length, 'person', 'people')}, each with one member number` : undefined}
        back={
          <Link href="/v2/manage" aria-label="Back to manage" className={`${btn.onPhoto} -ml-1`}>
            <ArrowLeft size={22} aria-hidden />
          </Link>
        }
        action={
          isAdmin && (
            <>
              <Link href="/v2/admin/membership" className={`${btn.onPhoto} px-4`}>
                <SlidersHorizontal size={17} aria-hidden />
                Membership settings
              </Link>
              <button
                type="button"
                onClick={(e) => {
                  remember(e);
                  setCreating(true);
                }}
                className={`${btn.onPhoto} px-4`}
              >
                <Plus size={18} aria-hidden />
                New person
              </button>
            </>
          )
        }
      >
        <SearchField label="Search by name, email or member number" placeholder="Name, email or member number" value={q} onChange={setQ} />
      </PageHeader>

      <main className="mx-auto max-w-3xl px-4 pt-2 md:px-8" style={tabBarPadding}>
        {isAdmin && (
          <PendingLogins
            onOpen={(id, e) => {
              remember(e);
              setOpenId(id);
            }}
          />
        )}
        {isAdmin && (
          <DashboardStrip
            result={dash}
            filters={filters}
            onFilters={setFilters}
            termsFilterable={termsKnown(all ?? [])}
            incomplete={all ? active.filter((p) => (p.missingRequired ?? []).length > 0).length : null}
            onOpen={(id) => setOpenId(id)}
          />
        )}
        {isAdmin && (
          <Duplicates
            result={dupes}
            term={term}
            canMerge={superAccess.isSuperUser}
            onReview={(d, e) => {
              remember(e);
              setMerge({ survivor: d.a, loser: d.b });
            }}
          />
        )}

        <section aria-labelledby="people-list" className="mt-6">
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <SectionTitle id="people-list">Everyone</SectionTitle>
            {isAdmin && (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" aria-pressed={selecting} onClick={() => (selecting ? endSelecting() : setSelecting(true))} className={chip(selecting)}>
                  <CheckSquare size={16} aria-hidden />
                  Select
                </button>
                <button type="button" onClick={() => setImporting(true)} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
                  <FileUp size={16} aria-hidden />
                  Import CSV
                </button>
                <ExportButton label="Export all" busyText="Exporting" call={() => exportPeopleCsv('all')} done="People exported" fail="The people were not exported. Try again." />
                <ExportButton label="Export roster CSV" busyText="Exporting" call={exportRosterCsv} done="Roster exported" fail="The roster was not exported. Try again." />
              </div>
            )}
          </div>

          <Filters
            filters={filters}
            onFilters={setFilters}
            levels={levels.data ?? DEFAULT_LEVELS}
            groups={GROUPS_ENABLED ? (groups.data ?? []).filter((g) => !g.archived) : null}
            onClear={() => setFilters(NO_FILTERS)}
            shown={all ? list.length : null}
            total={all?.length ?? 0}
          />
          {isAdmin && <SavedViews filters={filters} onPick={setFilters} />}

          <div className="mt-1">
            <Toggle
              label="Show merged"
              hint="Merged people are kept, read-only, so a merge can be undone."
              checked={showMerged}
              onChange={setShowMerged}
            />
          </div>
          <div className="mt-2">
            {people.error ? (
              <ErrorState title="People didn’t load" error={people.error} onRetry={people.refetch} />
            ) : !all ? (
              <ListSkeleton label="Loading people" />
            ) : list.length === 0 ? (
              <EmptyState
                title={term ? `No one matches “${q.trim()}”` : filtering ? 'No one matches these filters' : 'No people yet'}
                body={!term && !filtering ? 'Create the first person, or have a member sign in.' : undefined}
              />
            ) : (
              <>
                {selecting && (
                  <label className="mb-2 flex min-h-11 items-center gap-3 px-1 text-[15px] font-semibold">
                    <input
                      type="checkbox"
                      checked={list.length > 0 && list.every((p) => selected.includes(p.id))}
                      onChange={(e) => setSelected(e.target.checked ? [...new Set([...selected, ...list.map((p) => p.id)])] : selected.filter((id) => !list.some((p) => p.id === id)))}
                      className="size-5 accent-[var(--forest)]"
                    />
                    Select all {list.length.toLocaleString('en-CA')} shown
                  </label>
                )}
                <ul className={`${card} divide-y divide-[var(--line)] overflow-hidden`}>
                  {list.map((p) => (
                    <li key={p.id}>
                      <PersonRow
                        person={p}
                        select={selecting ? { checked: selected.includes(p.id), onToggle: () => toggle(p.id) } : undefined}
                        onOpen={(e) => {
                          remember(e);
                          setOpenId(p.id);
                        }}
                      />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>
        {selecting && <BulkBar selected={selected} people={all ?? []} onClear={() => setSelected([])} onExit={endSelecting} />}
      </main>

      {importing && <ImportWizard onClose={() => setImporting(false)} />}
      {creating && (
        <NewPersonSheet
          onClose={() => {
            setCreating(false);
            backToOpener();
          }}
          onCreated={(id) => {
            setCreating(false);
            setOpenId(id);
          }}
          onOpen={(id) => {
            setCreating(false);
            setOpenId(id);
          }}
        />
      )}
      {isAdmin && openId !== null && (
        <PersonSheet
          key={openId}
          id={openId}
          covered={!!merge}
          superAccess={superAccess}
          onClose={() => {
            setOpenId(null);
            backToOpener();
            const url = new URL(window.location.href);
            if (url.searchParams.has('person')) {
              url.searchParams.delete('person');
              router.replace(url.pathname + url.search + url.hash, { scroll: false });
            }
          }}
          onMerge={(survivor) => setMerge({ survivor, loser: null })}
          onOpenPerson={setOpenId}
        />
      )}
      {merge && (
        <MergeSheet
          survivor={merge.survivor}
          loser={merge.loser}
          people={(all ?? []).filter((p) => !p.mergedInto)}
          onClose={() => {
            setMerge(null);
            if (openId === null) backToOpener();
          }}
          onDone={(survivorId) => {
            setMerge(null);
            setOpenId(survivorId);
          }}
        />
      )}
    </>
  );
}

/* ---------- exports ---------- */

/** Societies Act: the roster leaves as a spreadsheet file (it replaces the old spreadsheet and EmailOctopus list). Export all adds custom fields and groups. */
function ExportButton({ label, busyText, call, done, fail }: { label: string; busyText: string; call: () => Promise<PersonActionResult<{ filename: string; csv: string }>>; done: string; fail: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setError(null);
    const r = await run(call, fail);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    downloadFile(r.data.filename, r.data.csv, 'text/csv;charset=utf-8');
    toast(`${done} as ${r.data.filename}.`);
  };
  return (
    <>
      <button type="button" onClick={go} disabled={busy} aria-busy={busy || undefined} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
        {busy ? <Loader2 size={16} aria-hidden className="animate-spin" /> : <Download size={16} aria-hidden />}
        {busy ? busyText : label}
      </button>
      {error && (
        <p role="alert" className="flex w-full items-start gap-1.5 text-[15px] font-semibold text-[var(--clay-ink)]">
          <AlertCircle size={16} aria-hidden className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}
    </>
  );
}

/* ---------- filters ---------- */

function Filters({
  filters,
  onFilters,
  levels,
  groups,
  onClear,
  shown,
  total,
}: {
  filters: PeopleFilters;
  onFilters: (f: PeopleFilters) => void;
  levels: MembershipLevel[];
  /** null = groups are switched off (lib/membershipFeatures.ts). */
  groups: PersonGroup[] | null;
  onClear: () => void;
  shown: number | null;
  total: number;
}) {
  const uid = useId();
  const select = 'min-w-0 flex-1 sm:flex-none';
  const set = (patch: Partial<PeopleFilters>) => onFilters({ ...filters, ...patch });
  const label = 'mb-1 block text-[13px] font-semibold text-[var(--ink-2)]';
  return (
    <div role="group" aria-label="Filters" className="mt-1 flex flex-wrap items-end gap-3">
      <div className={select}>
        <label htmlFor={`${uid}-type`} className={label}>
          Type
        </label>
        <select id={`${uid}-type`} value={filters.type} onChange={(e) => set({ type: e.target.value as '' | PersonType })} className={`${inputCls} h-11 sm:w-40`}>
          <option value="">All types</option>
          {(Object.keys(TYPE_LABEL) as PersonType[]).map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </select>
      </div>
      <div className={select}>
        <label htmlFor={`${uid}-level`} className={label}>
          Level
        </label>
        <select id={`${uid}-level`} value={filters.level} onChange={(e) => set({ level: e.target.value })} className={`${inputCls} h-11 sm:w-44`}>
          <option value="">All levels</option>
          {levels.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
              {l.active ? '' : ' (inactive)'}
            </option>
          ))}
        </select>
      </div>
      <div className={select}>
        <label htmlFor={`${uid}-state`} className={label}>
          Membership
        </label>
        <select id={`${uid}-state`} value={filters.state} onChange={(e) => set({ state: e.target.value as PeopleFilters['state'] })} className={`${inputCls} h-11 sm:w-44`}>
          <option value="">Any membership</option>
          <option value="active">Active (current, due soon, overdue, lifetime or waived)</option>
          {STATE_ORDER.map((s) => (
            <option key={s} value={s}>
              {STATE_LABEL[s]}
            </option>
          ))}
        </select>
      </div>
      {groups && (
        <div className={select}>
          <label htmlFor={`${uid}-group`} className={label}>
            Group
          </label>
          <select id={`${uid}-group`} value={filters.group} onChange={(e) => set({ group: e.target.value })} className={`${inputCls} h-11 sm:w-44`}>
            <option value="">Any group</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <button type="button" aria-pressed={filters.noLogin} onClick={() => set({ noLogin: !filters.noLogin })} className={chip(filters.noLogin)}>
        <UserX size={16} aria-hidden />
        No login
      </button>
      <button type="button" aria-pressed={filters.incomplete} onClick={() => set({ incomplete: !filters.incomplete })} className={chip(filters.incomplete)}>
        <TriangleAlert size={16} aria-hidden />
        Profile incomplete
      </button>
      {filters.newThisMonth && (
        <button type="button" aria-pressed onClick={() => set({ newThisMonth: false })} className={chip(true)}>
          New this month
        </button>
      )}
      {filters.noTerms && (
        <button type="button" aria-pressed onClick={() => set({ noTerms: false })} className={chip(true)}>
          No terms this year
        </button>
      )}
      {isFiltering(filters) && (
        <button type="button" onClick={onClear} className="press min-h-11 px-2 text-[15px] font-semibold underline underline-offset-2">
          Clear filters
        </button>
      )}
      {shown !== null && isFiltering(filters) && (
        <p role="status" className="num min-h-11 content-center text-sm text-[var(--ink-2)]">
          Showing {shown.toLocaleString('en-CA')} of {total.toLocaleString('en-CA')}
        </p>
      )}
    </div>
  );
}

/* ---------- list ---------- */

function LoginTag({ login }: { login: PersonLogin }) {
  return login.approved ? (
    <span className="rounded-full bg-[var(--bg-sunken)] px-2 py-0.5 text-xs font-semibold text-[var(--ink-2)]">Approved</span>
  ) : (
    <span className="rounded-full bg-[var(--bg-sunken)] px-2 py-0.5 text-xs font-semibold text-[var(--ink)]">Waiting for approval</span>
  );
}

function PersonRow({
  person: p,
  onOpen,
  select,
}: {
  person: PersonSummary;
  onOpen: (e: React.MouseEvent<HTMLElement>) => void;
  /** In Select mode the row is a checkbox with a label instead of a button that opens the person. */
  select?: { checked: boolean; onToggle: () => void };
}) {
  const body = (
    <>
      <Avatar name={p.displayName} size={40} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="truncate font-semibold">{p.displayName}</span>
          <span className="num text-sm text-[var(--ink-2)]">{p.memberNo}</span>
        </span>
        {p.mergedInto ? (
          <span className="block text-sm font-semibold text-[var(--ink-2)]">Merged into {who(p.mergedInto)}</span>
        ) : (
          <>
            <span className="mt-1 flex flex-wrap items-center gap-1.5">
              <TypeBadge type={p.personType} />
              {levelLabel(p.membership) !== STATE_LABEL[p.membership.state] && <MemberLevelChip membership={p.membership} />}
              <MembershipChip state={p.membership.state} />
              {p.isSuperUser && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2 py-0.5 text-xs font-bold whitespace-nowrap">
                  <ShieldCheck size={13} aria-hidden />
                  Super-User
                </span>
              )}
              {(p.missingRequired ?? []).length > 0 && (
                <span
                  title={`Missing: ${p.missingRequired.join(', ')}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--honey)] bg-[var(--surface)] px-2 py-0.5 text-xs font-bold whitespace-nowrap text-[var(--st-due-ink)]"
                >
                  <TriangleAlert size={13} aria-hidden />
                  Profile incomplete
                </span>
              )}
            </span>
            {p.logins.length === 0 ? (
              <span className="mt-1 block text-sm text-[var(--ink-2)]">No login</span>
            ) : (
              p.logins.map((l) => (
                <span key={l.authUserId} className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-[var(--ink-2)]">
                  <span className="truncate">{l.email ?? 'No email'}</span>
                  <LoginTag login={l} />
                </span>
              ))
            )}
            <span className="block text-sm text-[var(--ink-2)]">
              {plural(p.reportCount, 'report')}, {plural(p.stewardSiteCount, 'steward site')}
            </span>
          </>
        )}
      </span>
    </>
  );
  const cls = `flex min-h-16 w-full items-start gap-3 py-3 pr-2 pl-4 text-left transition-colors duration-[var(--dur-1)] hover:bg-[var(--bg)] active:bg-[var(--bg-sunken)] ${p.mergedInto ? 'bg-[var(--bg-sunken)]' : ''}`;
  return select ? (
    <label className={`${cls} cursor-pointer ${select.checked ? 'bg-[var(--bg-sunken)]' : ''}`}>
      <input type="checkbox" checked={select.checked} onChange={select.onToggle} aria-label={`Select ${p.displayName} ${p.memberNo}`} className="mt-3 size-5 shrink-0 accent-[var(--forest)]" />
      {body}
    </label>
  ) : (
    <button type="button" onClick={onOpen} className={cls}>
      {body}
      <ChevronRight size={18} aria-hidden className="mt-3 shrink-0 text-[var(--ink-2)]" />
    </button>
  );
}

function Duplicates({
  result,
  term,
  canMerge,
  onReview,
}: {
  result: { data?: DuplicateSuggestion[]; error: Error | null; refetch: () => void };
  /** F010b (#500): the People search; a pair stays when either person matches it. */
  term: string;
  /** Only a Super-User can merge; others still see the suggestions. */
  canMerge: boolean;
  onReview: (d: DuplicateSuggestion, e: React.MouseEvent<HTMLElement>) => void;
}) {
  if (result.error) return <ErrorState title="Possible duplicates didn’t load" error={result.error} onRetry={result.refetch} />;
  if (!result.data?.length) return null;
  const pairs = result.data.filter((d) => matches(d.a, term) || matches(d.b, term));
  return (
    <section aria-labelledby="people-dupes">
      <SectionTitle id="people-dupes">Possible duplicates</SectionTitle>
      <p className="text-sm text-[var(--ink-2)]">
        These are only suggestions. The app never merges people on its own. Two people can share a name, for example a father and
        son: check their emails and sites, and leave them apart if they are different people.
      </p>
      {pairs.length === 0 && <p className="mt-2 text-sm text-[var(--ink-2)]">No possible duplicates match this search.</p>}
      <ul hidden={pairs.length === 0} className={`${card} mt-2 divide-y divide-[var(--line)] overflow-hidden`}>
        {pairs.map((d) => (
          <li key={`${d.a.id}-${d.b.id}`} className="flex items-center gap-3 py-3 pr-3 pl-4">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">
                {who(d.a)} and {who(d.b)}
              </span>
              <span className="block text-sm text-[var(--ink-2)]">{d.reasons.join(', ')}</span>
            </span>
            {canMerge ? (
              <button
                type="button"
                onClick={(e) => onReview(d, e)}
                aria-label={`Review ${d.a.displayName} and ${d.b.displayName}`}
                className={`${btn.secondary} min-h-11 shrink-0 px-4 text-[15px]`}
              >
                Review
              </button>
            ) : (
              <span className="max-w-28 shrink-0 text-right text-sm text-[var(--ink-2)]">A Super-User can merge these</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
