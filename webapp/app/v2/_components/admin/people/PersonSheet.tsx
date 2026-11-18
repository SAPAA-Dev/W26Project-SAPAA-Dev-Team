'use client';

import { useId, useState } from 'react';
import { AlertCircle, BadgeCheck, CircleCheck, FileText, GitBranch, GitMerge, Hourglass, Loader2, RefreshCw, ShieldAlert, ShieldCheck, ShieldPlus, ShieldX, Split, TriangleAlert, Undo2 } from 'lucide-react';
import type { IdentityLogEntry, MembershipType, PersonDetail, PersonLogin } from '@/lib/personTypes';
import { GROUPS_ENABLED } from '@/lib/membershipFeatures';
import { getPersonFieldValues, getPersonGroups, listLevels, renewMembership, setPersonFieldValues } from '@/utils/membership-actions';
import {
  approveMembership,
  getPerson,
  recordTermsAcceptance,
  removePersonPhoto,
  setMembership,
  setPersonEmails,
  setPersonPhones,
  setPersonPhoto,
  updatePersonProfile,
} from '@/utils/person-actions';
import { useApi } from '@/app/v2/_lib/useApi';
import { formatDate } from '@/app/v2/_components/flows/format';
import { edmontonToday } from '@/lib/dates';
import { btn, EmptyState, ErrorState, Field, fieldAria, inputCls, ListSkeleton, SectionTitle, Sheet } from '@/app/v2/_components/flows/ui';
import { MenuRow, MenuRule, plural, toast, Toggle } from '../shared';
import { MemberCard, MemberLevelChip, MembershipChip, monthYear, nextPayText, RoleChip, roleOf, run } from '../../people/bits';
import { modeOf, renewTarget } from '../../people/renewal';
import { DEFAULT_LEVELS } from '../../people/levels';
import { applicable, CustomFieldsForm } from '../../people/CustomFields';
import { TabBar } from '../../people/TabBar';
import { NotesTab } from './NotesTab';
import { ProfileEditor, type ProfileActions } from '../../people/ProfileEditor';
import { Certificates } from '../../people/Certificates';
import { ACTION_WORDS, REASON_MAX, refreshPeople, who } from './common';
import { AssignConfirm, DetachConfirm, SuperUserConfirm, UndoConfirm } from './IdentityDialogs';
import { BranchSheet } from './BranchSheet';

/* US 1.0.7 (F016a-g): one Person, in seven tabs. The server actions check the admin role again; this only decides what is drawn. */

const TABS = [
  ['overview', 'Overview'],
  ['profile', 'Profile'],
  ['membership', 'Membership'],
  ['notes', 'Notes'],
  ['logins', 'Logins & access'],
  ['branches', 'Branches'],
  ['history', 'History'],
] as const;
type TabKey = (typeof TABS)[number][0];

type Step = { kind: 'detach'; login: PersonLogin } | { kind: 'assign'; by: 'email' | 'name' } | { kind: 'undo'; entry: IdentityLogEntry } | { kind: 'branch' } | { kind: 'superuser'; on: boolean } | null;

/** What the viewer may do about Super-Users: a Super-User may merge and manage; while there is none, any admin may make the first. */
export type SuperAccess = { isSuperUser: boolean; bootstrap: boolean };

export function PersonSheet({
  id,
  covered,
  onClose,
  superAccess = { isSuperUser: false, bootstrap: false },
  onMerge,
  onOpenPerson,
}: {
  id: number;
  covered: boolean;
  onClose: () => void;
  superAccess?: SuperAccess;
  onMerge: (survivor: PersonDetail) => void;
  onOpenPerson: (id: number) => void;
}) {
  const detail = useApi(`admin:person:${id}`, () => getPerson(id));
  const [tab, setTab] = useState<TabKey>('overview');
  const [step, setStep] = useState<Step>(null);
  const p = detail.data;
  const done = (message: string) => {
    setStep(null);
    toast(message);
    refreshPeople();
  };

  return (
    <>
      <Sheet
        open={!covered && !step}
        onClose={onClose}
        title={p?.displayName ?? 'Person'}
        description={p ? `SAPAA member number ${p.memberNo}` : undefined}
      >
        {detail.error ? (
          <ErrorState title="This person didn’t load" error={detail.error} onRetry={detail.refetch} />
        ) : detail.data === null ? (
          <EmptyState title="This person was not found" />
        ) : !p ? (
          <ListSkeleton label="Loading person" rows={3} />
        ) : (
          <div className="flex flex-col gap-5">
            {p.mergedInto && (
              <p className="rounded-[var(--radius-m)] bg-[var(--bg-sunken)] p-3 text-[15px] font-semibold">
                Merged into {who(p.mergedInto)}. This record is kept read-only so the merge can be undone.
              </p>
            )}
            {!p.mergedInto && (p.missingRequired ?? []).length > 0 && <IncompleteBanner missing={p.missingRequired} onGo={setTab} />}
            <TabBar tabs={TABS} value={tab} onChange={setTab} label="About this person" idPrefix="person" />
            <div role="tabpanel" id={`person-panel-${tab}`} aria-labelledby={`person-tab-${tab}`} tabIndex={0} className="flex flex-col gap-5 outline-offset-4">
              {tab === 'overview' && <Overview p={p} />}
              {tab === 'profile' &&
                (p.mergedInto ? (
                  <ReadOnly />
                ) : (
                  <>
                    <ProfileEditor
                      mode="admin"
                      displayName={p.displayName}
                      profile={p.profile}
                      actions={actionsFor(p.id)}
                      onSaved={(m) => {
                        toast(m);
                        refreshPeople();
                      }}
                      onPhotoChanged={refreshPeople}
                    />
                    <MoreDetails p={p} />
                    <Certificates personId={p.id} />
                  </>
                ))}
              {/* Keyed on the stored values, so a Renew or another save resets the form instead of leaving the old date to be saved back. */}
              {tab === 'membership' && (p.mergedInto ? <ReadOnly /> : <Membership key={`${p.membership.type}|${p.membership.nextPayDue}|${p.membership.waived}`} p={p} />)}
              {tab === 'notes' && <NotesTab personId={p.id} readOnly={!!p.mergedInto} />}
              {tab === 'logins' && <Logins p={p} onStep={setStep} onMerge={() => onMerge(p)} superAccess={superAccess} />}
              {tab === 'branches' && <Branches p={p} onStep={setStep} onOpenPerson={onOpenPerson} />}
              {tab === 'history' && <History p={p} canUndoMerge={superAccess.isSuperUser} onUndo={(entry) => setStep({ kind: 'undo', entry })} />}
            </div>
          </div>
        )}
      </Sheet>

      {p && step?.kind === 'detach' && <DetachConfirm person={p} login={step.login} onClose={() => setStep(null)} onDone={done} />}
      {p && step?.kind === 'assign' && <AssignConfirm person={p} by={step.by} onClose={() => setStep(null)} onDone={done} />}
      {p && step?.kind === 'superuser' && <SuperUserConfirm person={p} on={step.on} onClose={() => setStep(null)} onDone={done} />}
      {p && step?.kind === 'undo' && <UndoConfirm entry={step.entry} onClose={() => setStep(null)} onDone={done} />}
      {p && step?.kind === 'branch' && (
        <BranchSheet
          from={p}
          onClose={() => setStep(null)}
          onDone={(newId) => {
            setStep(null);
            onOpenPerson(newId);
          }}
        />
      )}
    </>
  );
}

const actionsFor = (personId: number): ProfileActions => ({
  updateProfile: (patch) => updatePersonProfile(personId, patch),
  setEmails: (emails) => setPersonEmails(personId, emails),
  setPhones: (phones) => setPersonPhones(personId, phones),
  setPhoto: (form) => setPersonPhoto(personId, form),
  removePhoto: () => removePersonPhoto(personId),
});

/** 1.0.7 FA-8: which required details are empty, and where to fill them in. The record is still saved and usable. */
function IncompleteBanner({ missing, onGo }: { missing: string[]; onGo: (tab: TabKey) => void }) {
  return (
    <div role="region" aria-label="Profile incomplete" className="flex flex-col gap-2 rounded-[var(--radius-m)] border border-[var(--honey)] bg-[var(--surface)] p-3.5">
      <p className="flex items-center gap-2 text-[15px] font-bold">
        <TriangleAlert size={18} aria-hidden className="shrink-0 text-[var(--st-due-ink)]" />
        Profile incomplete
      </p>
      <p className="text-[15px]">Missing: {missing.join(', ')}.</p>
      <p className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onGo('profile')} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
          Open Profile
        </button>
        <button type="button" onClick={() => onGo('membership')} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
          Open Membership
        </button>
      </p>
    </div>
  );
}

const ReadOnly = () => <p className="rounded-[var(--radius-m)] bg-[var(--bg-sunken)] p-3 text-[15px]">This record was merged, so it cannot be edited. Undo the merge from History to edit it again.</p>;

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-[var(--radius-m)] bg-[var(--bg-sunken)] p-3">
      <p className="num text-2xl leading-none font-bold [font-stretch:87.5%]">{value}</p>
      <p className="mt-1.5 text-[13px] leading-tight text-[var(--ink-2)]">{label}</p>
      {note && <p className="mt-0.5 text-xs font-semibold">{note}</p>}
    </div>
  );
}

/* ---------- overview ---------- */

function Overview({ p }: { p: PersonDetail }) {
  const primary = p.profile.emails.find((e) => e.isPrimary)?.email ?? p.contactEmail;
  const groups = useApi(GROUPS_ENABLED ? `admin:person:${p.id}:groups` : null, () => getPersonGroups(p.id));
  return (
    <>
      <MemberCard memberNo={p.memberNo} displayName={p.displayName} personType={p.personType} membership={p.membership} photoUrl={p.profile.photoUrl} groups={GROUPS_ENABLED ? groups.data?.map((g) => ({ name: g.name, role: g.role })) : undefined} />

      <section aria-label="What hangs on this person">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Tile label="Reports" value={p.reportCount.toLocaleString('en-CA')} />
          <Tile label="Steward sites" value={p.stewardSiteCount.toLocaleString('en-CA')} />
          <Tile label="Activity points" value={p.activityPoints.toLocaleString('en-CA')} />
          <Tile
            label="Terms accepted"
            value={p.profile.termsAcceptances.length.toLocaleString('en-CA')}
            note={p.profile.acceptedTermsThisYear ? 'This year: accepted' : 'This year: not yet'}
          />
        </div>
      </section>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[15px]">
        <dt className="text-[var(--ink-2)]">Contact email</dt>
        <dd className="break-all">{primary ?? 'None'}</dd>
        <dt className="text-[var(--ink-2)]">Steward of</dt>
        <dd>{p.stewardSites.length ? p.stewardSites.map((s) => s.name).join(', ') : 'No sites'}</dd>
        <dt className="text-[var(--ink-2)]">SIR-SAPAA role</dt>
        <dd>
          <RoleChip role={roleOf(p.profile.sirRole)} />
        </dd>
        {GROUPS_ENABLED && (
          <>
            <dt className="text-[var(--ink-2)]">Groups</dt>
            <dd>
              {groups.error ? 'Groups did not load' : !groups.data ? 'Loading' : groups.data.length ? groups.data.map((g) => (g.role ? `${g.name} (${g.role})` : g.name)).join(', ') : 'Not in any group'}
            </dd>
          </>
        )}
        <dt className="text-[var(--ink-2)]">Skills</dt>
        <dd>{p.skills.join(', ') || 'None'}</dd>
        <dt className="text-[var(--ink-2)]">Focus areas</dt>
        <dd>{p.focusAreas.join(', ') || 'None'}</dd>
        {p.mergedFrom.length > 0 && (
          <>
            <dt className="text-[var(--ink-2)]">Merged from</dt>
            <dd>{p.mergedFrom.map(who).join(', ')}</dd>
          </>
        )}
      </dl>
    </>
  );
}

/* ---------- membership ---------- */

function Membership({ p }: { p: PersonDetail }) {
  const year = Number(edmontonToday().slice(0, 4));
  const m = p.membership;
  const levels = useApi('membership:levels:all', () => listLevels(true));
  const [type, setType] = useState<MembershipType | ''>(m.type ?? '');
  const [due, setDue] = useState(m.nextPayDue ?? '');
  const [waived, setWaived] = useState(m.waived);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [recording, setRecording] = useState(false);
  const [approving, setApproving] = useState(false);
  const [approveReason, setApproveReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [renewError, setRenewError] = useState<string | null>(null);
  const [termsError, setTermsError] = useState<string | null>(null);
  const [approveError, setApproveError] = useState<string | null>(null);
  const uid = useId();
  // Until the real levels load (or if they fail), the five starting levels keep the picker usable.
  const options = (levels.data ?? DEFAULT_LEVELS).filter((l) => l.active || l.code === m.type);
  const level = options.find((l) => l.code === type);
  const mode = level ? modeOf(level) : type === 'lifetime' ? 'never' : 'calendar_year';
  const payable = type !== '' && mode !== 'never';
  const dirty = type !== (m.type ?? '') || (payable && !waived ? due : '') !== (m.nextPayDue ?? '') || (payable && waived) !== m.waived;
  const own = options.find((l) => l.code === m.type);
  const target = own && payable && !waived && !dirty ? renewTarget(own, m) : null;
  const goaGuest = options.filter((l) => l.code === 'invited_guest' || l.code === 'goa_staff');

  const save = async () => {
    setSaving(true);
    setError(null);
    const r = await run(
      () => setMembership(p.id, { type: type || null, nextPayDue: payable && !waived && due ? due : null, waived: payable && waived }, ...(reason.trim() ? [reason.trim()] : [])),
      'The membership was not saved. Try again.',
    );
    setSaving(false);
    if (!r.ok) return setError(r.error);
    setReason('');
    toast('Membership saved.');
    refreshPeople();
  };
  const renew = async () => {
    setRenewing(true);
    setRenewError(null);
    const r = await run(() => renewMembership(p.id), 'The membership was not renewed. Try again.');
    setRenewing(false);
    if (!r.ok) return setRenewError(r.error);
    toast(`Renewed. Membership now expires ${formatDate(r.data.nextPayDue)}.`);
    refreshPeople();
  };
  const record = async () => {
    setRecording(true);
    setTermsError(null);
    const r = await run(() => recordTermsAcceptance(p.id, year), 'The acceptance was not recorded. Try again.');
    setRecording(false);
    if (!r.ok) return setTermsError(r.error);
    toast(`Terms for ${year} recorded.`);
    refreshPeople();
  };
  const approve = async () => {
    setApproving(true);
    setApproveError(null);
    const r = await run(() => approveMembership(p.id, ...(approveReason.trim() ? [approveReason.trim()] : [])), 'The membership was not approved. Try again.');
    setApproving(false);
    if (!r.ok) return setApproveError(r.error);
    setApproveReason('');
    toast('Membership approved.');
    refreshPeople();
  };
  const accepted = [...p.profile.termsAcceptances].sort((a, b) => b.year - a.year);

  return (
    <>
      <section aria-labelledby={`${uid}-ms`} className="flex flex-col gap-4">
        <div>
          <SectionTitle id={`${uid}-ms`}>Membership</SectionTitle>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[15px]">
            <MemberLevelChip membership={m} />
            <MembershipChip state={m.state} />
            <span className="text-[var(--ink-2)]">{nextPayText(m)}</span>
          </p>
          {(m.memberSince || m.levelChangedAt) && (
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 text-[15px]">
              {m.memberSince && (
                <>
                  <dt className="text-[var(--ink-2)]">Member since</dt>
                  <dd>{monthYear(m.memberSince)}</dd>
                </>
              )}
              {m.levelChangedAt && (
                <>
                  <dt className="text-[var(--ink-2)]">Level changed</dt>
                  <dd>{formatDate(m.levelChangedAt)}</dd>
                </>
              )}
            </dl>
          )}
        </div>

        {m.state === 'pending' && (
          <div role="region" aria-labelledby={`${uid}-pending`} className="flex flex-col gap-3 rounded-[var(--radius-m)] border border-[var(--honey)] bg-[var(--surface)] p-4">
            <p id={`${uid}-pending`} className="flex items-center gap-2 text-[16px] font-bold">
              <Hourglass size={18} aria-hidden className="shrink-0 text-[var(--st-due-ink)]" />
              Pending
            </p>
            <p className="text-[15px]">
              This level needs an admin to approve it. Record the {year} terms first (below, or the member accepts them on their own page), then approve.
            </p>
            <Field id={`${uid}-approve-reason`} label="Note" hint="Optional. Saved in History." counter={`${approveReason.length}/${REASON_MAX}`}>
              <input {...fieldAria(`${uid}-approve-reason`, null, true)} value={approveReason} maxLength={REASON_MAX} autoComplete="off" disabled={approving} onChange={(e) => setApproveReason(e.target.value)} className={`${inputCls} h-12`} />
            </Field>
            {approveError && <Alert>{approveError}</Alert>}
            <button type="button" onClick={approve} disabled={approving} className={`${btn.primary} self-start`}>
              {approving ? <Loader2 size={18} aria-hidden className="animate-spin" /> : <BadgeCheck size={18} aria-hidden />}
              Approve membership
            </button>
          </div>
        )}

        <Field
          id={`${uid}-type`}
          label="Membership type"
          hint={
            level
              ? [
                  level.description,
                  mode === 'never' ? 'Never expires.' : mode === 'calendar_year' ? `Ends on Dec 31, with ${plural(level.graceDays, 'day')} of grace.` : `Renews every ${plural(level.renewalMonths ?? 12, 'month')}, ${plural(level.graceDays, 'day')} of grace.`,
                  level.requiresApproval ? 'Needs approval.' : null,
                ].filter(Boolean).join(' ')
              : 'Levels are set in Membership settings. Invited guests and government (GoA) staff apply through the usual access request, then are marked here.'
          }
        >
          <select {...fieldAria(`${uid}-type`, null, true)} value={type} onChange={(e) => setType(e.target.value as MembershipType | '')} className={`${inputCls} h-12`}>
            <option value="">No membership</option>
            {options.filter((l) => !goaGuest.includes(l)).map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
                {l.active ? '' : ' (inactive)'}
              </option>
            ))}
            {goaGuest.length > 0 && (
              <optgroup label="GoA and Guest">
                {goaGuest.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                    {l.active ? '' : ' (inactive)'}
                  </option>
                ))}
              </optgroup>
            )}
            {type && !options.some((l) => l.code === type) && <option value={type}>{type}</option>}
          </select>
        </Field>
        {payable ? (
          <>
            <Toggle label="Waived" hint="No expiry date applies while this is on." checked={waived} onChange={setWaived} />
            <Field
              id={`${uid}-due`}
              label="Membership expires"
              hint={waived ? 'Not needed while the membership is waived.' : 'Pick any date, for example a board-approved pro bono extension. Changes are saved in History.'}
            >
              <input {...fieldAria(`${uid}-due`, null, true)} type="date" value={due} disabled={waived} onChange={(e) => setDue(e.target.value)} className={`${inputCls} h-12`} />
            </Field>
          </>
        ) : (
          type !== '' && <p className="text-[15px] text-[var(--ink-2)]">{level?.name ?? 'This level'} never expires, so there is no expiry date.</p>
        )}
        {dirty && (
          <Field id={`${uid}-reason`} label="Reason" hint="Optional. Saved in History with the old and new values." counter={`${reason.length}/${REASON_MAX}`}>
            <input {...fieldAria(`${uid}-reason`, null, true)} value={reason} maxLength={REASON_MAX} autoComplete="off" onChange={(e) => setReason(e.target.value)} className={`${inputCls} h-12`} />
          </Field>
        )}
        {error && <Alert>{error}</Alert>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={save} disabled={saving || !dirty} className={`${btn.primary}`}>
            {saving && <Loader2 size={18} aria-hidden className="animate-spin" />}
            {saving ? 'Saving' : 'Save membership'}
          </button>
          {target && (
            <button type="button" onClick={renew} disabled={renewing} className={`${btn.secondary}`}>
              {renewing ? <Loader2 size={18} aria-hidden className="animate-spin" /> : <RefreshCw size={18} aria-hidden />}
              Renew to {formatDate(target)}
            </button>
          )}
        </div>
        {target && own && (
          <p className="-mt-2 text-sm text-[var(--ink-2)]">
            {modeOf(own) === 'calendar_year'
              ? 'Renew ends the membership on Dec 31. A membership that is still open, or inside its grace days, moves to the end of next year. A new or lapsed one ends this year, or next year when renewed on or after July 1.'
              : `Renew adds ${plural(own.renewalMonths ?? 12, 'month')}, counting from today or the current expiry, whichever is later.`}
          </p>
        )}
        {renewError && <Alert>{renewError}</Alert>}
      </section>

      <MenuRule />

      <section aria-labelledby={`${uid}-terms`}>
        <SectionTitle id={`${uid}-terms`}>Annual terms and conditions</SectionTitle>
        {accepted.length === 0 ? (
          <p className="mt-1 text-[15px] text-[var(--ink-2)]">No year accepted yet.</p>
        ) : (
          <ul className="mt-1 divide-y divide-[var(--line)]">
            {accepted.map((t) => (
              <li key={t.year} className="flex items-center gap-3 py-2.5 text-[15px]">
                <CircleCheck size={18} aria-hidden className="shrink-0 text-[var(--st-recent-ink)]" />
                <span className="min-w-0 flex-1">
                  <span className="num font-semibold">{t.year}</span> accepted {formatDate(t.acceptedAt)}
                  {t.recordedByEmail && <span className="block text-sm text-[var(--ink-2)]">Recorded by {t.recordedByEmail}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
        {termsError && <Alert>{termsError}</Alert>}
        <button type="button" onClick={record} disabled={recording || p.profile.acceptedTermsThisYear} className={`${btn.secondary} mt-3 min-h-11 px-4 text-[15px]`}>
          {recording ? <Loader2 size={16} aria-hidden className="animate-spin" /> : <FileText size={16} aria-hidden />}
          {p.profile.acceptedTermsThisYear ? `${year} accepted` : `Record acceptance for ${year}`}
        </button>
        <p className="mt-1.5 text-sm text-[var(--ink-2)]">Use this when the member agreed outside the app, for example on paper.</p>
      </section>
    </>
  );
}

/** F016 custom fields: "More details", one input per field, by type. Admins see every field that applies to this kind of person. */
function MoreDetails({ p }: { p: PersonDetail }) {
  const values = useApi(`admin:person:${p.id}:fields`, () => getPersonFieldValues(p.id));
  if (values.error) return <ErrorState title="More details didn’t load" error={values.error} onRetry={values.refetch} />;
  if (!values.data) return null;
  const shown = applicable(values.data, p.personType);
  if (shown.length === 0) return null;
  return (
    <>
      <MenuRule />
      <CustomFieldsForm
        // A new key when the values reload, so the form starts from what is stored.
        key={shown.map((v) => `${v.field.id}:${JSON.stringify(v.value)}`).join('|')}
        title="More details"
        note="Extra details SAPAA keeps about this person. Set up in Membership settings."
        values={shown}
        save={(vals) => setPersonFieldValues(p.id, vals)}
        onSaved={() => {
          toast('Details saved.');
          refreshPeople();
        }}
      />
    </>
  );
}

function Alert({ children }: { children: string }) {
  return (
    <p role="alert" className="flex items-start gap-1.5 text-[15px] font-semibold text-[var(--clay-ink)]">
      <AlertCircle size={16} aria-hidden className="mt-0.5 shrink-0" />
      {children}
    </p>
  );
}

/* ---------- logins and access ---------- */

function LoginTag({ login }: { login: PersonLogin }) {
  return login.approved ? (
    <span className="rounded-full bg-[var(--bg-sunken)] px-2 py-0.5 text-xs font-semibold text-[var(--ink-2)]">Approved</span>
  ) : (
    <span className="rounded-full bg-[var(--bg-sunken)] px-2 py-0.5 text-xs font-semibold text-[var(--ink)]">Waiting for approval</span>
  );
}

function Logins({ p, onStep, onMerge, superAccess }: { p: PersonDetail; onStep: (s: Step) => void; onMerge: () => void; superAccess: SuperAccess }) {
  const approved = p.logins.some((l) => l.approved);
  const role = roleOf(p.profile.sirRole);
  // Make: a Super-User, or anyone while there is none. Remove: a Super-User only.
  const mayManage = !p.mergedInto && (p.isSuperUser ? superAccess.isSuperUser : superAccess.isSuperUser || superAccess.bootstrap);
  return (
    <>
      <section aria-label="Access" className="rounded-[var(--radius-m)] bg-[var(--bg-sunken)] p-4">
        <p className="flex items-center gap-2 text-[16px] font-bold">
          {approved ? <ShieldCheck size={20} aria-hidden className="shrink-0 text-[var(--st-recent-ink)]" /> : <ShieldAlert size={20} aria-hidden className="shrink-0 text-[var(--st-due-ink)]" />}
          {approved ? 'Has an approved login' : p.logins.length ? 'No approved login yet' : 'No login'}
        </p>
        <p className="mt-1 text-[15px] text-[var(--ink-2)]">
          {approved
            ? 'This person can sign in to SIR-SAPAA.'
            : p.logins.length
              ? 'A login is waiting for approval, so this person cannot sign in yet.'
              : 'This person cannot sign in. Their older reports can still be credited to them.'}
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-[15px]">
          <span className="text-[var(--ink-2)]">SIR-SAPAA role</span>
          <RoleChip role={role} />
        </p>
        <p className="mt-1 text-sm text-[var(--ink-2)]">
          The role comes from the logins: a person is an administrator when any approved login is an admin, and a Super-User when they are also marked as one below. Admin access itself is granted on the Accounts page.
        </p>
      </section>

      <section aria-labelledby="person-super" className="rounded-[var(--radius-m)] border border-[var(--line)] p-4">
        <SectionTitle id="person-super">Super-User</SectionTitle>
        <p className="mt-1 text-[15px]">
          {p.isSuperUser ? `${p.displayName} is a Super-User.` : `${p.displayName} is not a Super-User.`} Only a Super-User can merge people, undo a merge, and make or remove Super-Users.
        </p>
        {p.isSuperUser && role !== 'Super-User' && <p className="mt-1 text-sm text-[var(--ink-2)]">The mark has no effect until this person has an approved administrator login.</p>}
        {mayManage ? (
          <>
            {superAccess.bootstrap && !p.isSuperUser && <p className="mt-1 text-sm text-[var(--ink-2)]">No one is a Super-User yet, so any administrator can make the first one.</p>}
            <button
              type="button"
              onClick={() => onStep({ kind: 'superuser', on: !p.isSuperUser })}
              className={`${btn.secondary} mt-3 min-h-11 px-4 text-[15px]`}
            >
              {p.isSuperUser ? <ShieldX size={16} aria-hidden /> : <ShieldPlus size={16} aria-hidden />}
              {p.isSuperUser ? 'Remove Super-User' : 'Make Super-User'}
            </button>
          </>
        ) : (
          !p.mergedInto && <p className="mt-1 text-sm text-[var(--ink-2)]">Only a Super-User can make or remove a Super-User.</p>
        )}
      </section>

      <section aria-labelledby="person-logins">
        <SectionTitle id="person-logins">Logins</SectionTitle>
        {p.logins.length === 0 ? (
          <p className="text-[15px] text-[var(--ink-2)]">No login. This person cannot sign in.</p>
        ) : (
          <ul className="mt-1 divide-y divide-[var(--line)]">
            {p.logins.map((l) => (
              <li key={l.authUserId} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5 font-semibold">
                    <span className="break-all">{l.email ?? 'No email'}</span>
                    {l.primary && <span className="rounded-full border border-[var(--line)] px-2 py-0.5 text-xs font-semibold">Primary</span>}
                    <LoginTag login={l} />
                  </span>
                  <span className="block text-sm text-[var(--ink-2)]">
                    {l.role === 'admin' ? 'Admin' : 'Steward'}, last signed in {l.lastSignInAt ? formatDate(l.lastSignInAt) : 'never'}
                  </span>
                </span>
                {p.logins.length > 1 && !p.mergedInto && (
                  <button
                    type="button"
                    onClick={() => onStep({ kind: 'detach', login: l })}
                    aria-label={`Move ${l.email ?? 'this login'} to a new person`}
                    className={`${btn.secondary} min-h-11 px-3 text-[15px]`}
                  >
                    <Split size={16} aria-hidden />
                    Move to a new person
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {!p.mergedInto && (
        <div>
          <MenuRule />
          {superAccess.isSuperUser ? (
            <MenuRow icon={GitMerge} label="Merge another person into this one" hint="Their logins, reports and sites move here. You choose which details stay." onClick={onMerge} />
          ) : (
            <p className="flex items-start gap-2 px-1 py-3 text-[15px] text-[var(--ink-2)]">
              <GitMerge size={18} aria-hidden className="mt-0.5 shrink-0" />
              Only a Super-User can merge people.
            </p>
          )}
          <MenuRow
            icon={FileText}
            label="Give reports by typed email"
            hint="Older reports with an email typed in question 11 and no login"
            onClick={() => onStep({ kind: 'assign', by: 'email' })}
          />
          <MenuRow
            icon={FileText}
            label="Give reports by typed name"
            hint="Older reports with a steward name typed in question 12 and no login"
            onClick={() => onStep({ kind: 'assign', by: 'name' })}
          />
        </div>
      )}
    </>
  );
}

/* ---------- branches ---------- */

function Branches({ p, onStep, onOpenPerson }: { p: PersonDetail; onStep: (s: Step) => void; onOpenPerson: (id: number) => void }) {
  const { branchedFrom, branches } = p.profile;
  const row = (r: { id: number; memberNo: string; displayName: string }) => (
    <li key={r.id} className="flex items-center gap-3 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{r.displayName}</span>
        <span className="num block text-sm text-[var(--ink-2)]">{r.memberNo}</span>
      </span>
      <button type="button" onClick={() => onOpenPerson(r.id)} aria-label={`Open ${who(r)}`} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
        Open
      </button>
    </li>
  );
  return (
    <>
      <p className="text-[15px] text-[var(--ink-2)]">
        When a member of a household or organization becomes a Person of their own, for example a child who gets their own membership, they branch off here with a new member number.
      </p>
      <section aria-labelledby="person-from">
        <SectionTitle id="person-from">Branched from</SectionTitle>
        {branchedFrom ? <ul className="divide-y divide-[var(--line)]">{row(branchedFrom)}</ul> : <p className="text-[15px] text-[var(--ink-2)]">This person did not branch from anyone.</p>}
      </section>
      <section aria-labelledby="person-branches">
        <SectionTitle id="person-branches">Branches</SectionTitle>
        {branches.length === 0 ? (
          <p className="text-[15px] text-[var(--ink-2)]">No one has branched from this person.</p>
        ) : (
          <>
            <p className="text-sm text-[var(--ink-2)]">{plural(branches.length, 'person', 'people')} branched from {p.displayName}.</p>
            <ul className="divide-y divide-[var(--line)]">{branches.map(row)}</ul>
          </>
        )}
      </section>
      {!p.mergedInto && (
        <div>
          <MenuRule />
          <MenuRow icon={GitBranch} label="Branch a new Person" hint="Give a member their own member number, and move logins with them" onClick={() => onStep({ kind: 'branch' })} />
        </div>
      )}
    </>
  );
}

/* ---------- history ---------- */

function History({ p, onUndo, canUndoMerge }: { p: PersonDetail; onUndo: (e: IdentityLogEntry) => void; canUndoMerge: boolean }) {
  return (
    <section aria-labelledby="person-history">
      <SectionTitle id="person-history">History</SectionTitle>
      {p.history.length === 0 ? (
        <p className="text-[15px] text-[var(--ink-2)]">No merges or moves yet.</p>
      ) : (
        <ul className="mt-1 divide-y divide-[var(--line)]">
          {p.history.map((h) => (
            <li key={h.id} className="flex flex-wrap items-start gap-x-3 gap-y-1 py-2.5">
              <span className="min-w-0 flex-1 text-[15px]">
                <span className="flex flex-wrap items-center gap-1.5 font-semibold">
                  {ACTION_WORDS[h.action]}
                  {h.undoneAt && <span className="rounded-full bg-[var(--bg-sunken)] px-2 py-0.5 text-xs font-semibold">Undone</span>}
                </span>
                <span className="block">{h.summary}</span>
                {h.reason && <span className="block text-[var(--ink-2)]">Reason: {h.reason}</span>}
                <span className="block text-sm text-[var(--ink-2)]">
                  {h.actorLabel ?? (h.actorEmail ? 'Someone without a person record' : 'Unknown admin')}, {formatDate(h.createdAt)}
                </span>
              </span>
              {(h.action === 'membership' || h.action === 'super_user') && <span className="text-sm text-[var(--ink-2)]">Cannot be undone. Make the change again instead.</span>}
              {h.canUndo && h.action === 'merge' && !canUndoMerge && <span className="text-sm text-[var(--ink-2)]">Only a Super-User can undo a merge.</span>}
              {h.canUndo && h.action !== 'membership' && h.action !== 'super_user' && (h.action !== 'merge' || canUndoMerge) && (
                <button
                  type="button"
                  onClick={() => onUndo(h)}
                  aria-label={`Undo: ${ACTION_WORDS[h.action]}, ${h.summary}`}
                  className={`${btn.secondary} min-h-11 px-3 text-[15px]`}
                >
                  <Undo2 size={16} aria-hidden />
                  Undo
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
