'use client';

import { useEffect, useRef, useState } from 'react';
import { Archive, Download, Eye, EyeOff, MoreHorizontal, PencilLine, UserRoundCog } from 'lucide-react';
import { getAllUsers, reassignReportOwner, type User } from '@/utils/admin-actions';
import { invalidate } from '@/app/v2/_lib/useApi';
import type { Report } from '@/lib/api/v1/types';
import {
  archiveSiteInspectionReport,
  getSiteInspectionReportDeleteImpact,
  setFormResponseActive,
  type SiteInspectionReportDeleteImpact,
} from '@/utils/supabase/reports';
import { btn, inputCls, Sheet } from '@/app/v2/_components/flows/ui';
import { formatDate, siteHref } from '@/app/v2/_components/flows/format';
import { EditReportSheet } from '@/app/v2/_components/flows/EditReport';
import { Confirm, errMsg, ImpactList, MenuRow, MenuRule, refreshSite, toast, useIsAdmin } from './shared';
import { PdfSheet } from './pdf';

type Panel = 'menu' | 'edit' | 'pdf' | 'archive' | 'owner';

/**
 * The admin row under a report in the site timeline: a Disabled tag when stewards cannot see the report,
 * and Manage (edit answers, disable or enable, PDF, archive), as on the classic admin site page.
 */
export default function AdminReportActions({ report, returnTo }: { report: Report; returnTo?: string }) {
  const isAdmin = useIsAdmin();
  const trigger = useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [toggling, setToggling] = useState(false);
  if (!isAdmin) return null;

  // The site timeline opens the editor by default; the report page passes its own URL.
  const editReturnTo = returnTo ?? siteHref(report.siteSlug);
  const active = report.isActive !== false;
  const name = report.inspectionNo ? `Report ${report.inspectionNo}` : `Report from ${formatDate(report.date)}`;
  const close = () => {
    setPanel(null);
    // The sheets unmount; focus goes back to the button that opened them.
    requestAnimationFrame(() => trigger.current?.focus());
  };

  const toggle = async () => {
    setToggling(true);
    try {
      await setFormResponseActive(report.id, !active);
      toast(active ? `${name} disabled. Stewards no longer see it.` : `${name} enabled.`);
      refreshSite(report.siteSlug);
      close();
    } catch (e) {
      toast(errMsg(e, 'The report did not change. Try again.'), 'error');
    } finally {
      setToggling(false);
    }
  };

  return (
    <>
      <div className="flex min-h-11 items-center gap-2 border-t border-dashed border-[var(--line)] pr-1 pl-4">
        {!active && (
          <span className="flex items-center gap-1.5 text-[13px] font-bold text-[var(--st-due-ink)]">
            <EyeOff size={14} aria-hidden />
            Disabled, hidden from stewards
          </span>
        )}
        <button
          ref={trigger}
          type="button"
          onClick={() => setPanel('menu')}
          aria-haspopup="dialog"
          aria-label={`Manage ${name.toLowerCase()}`}
          className="press ml-auto flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-[var(--ink-2)] hover:bg-[var(--bg-sunken)] hover:text-[var(--ink)]"
        >
          Manage
          <MoreHorizontal size={18} aria-hidden />
        </button>
      </div>

      {panel && (
        <>
          <Sheet
            open={panel === 'menu'}
            onClose={close}
            title={name}
            description={`${report.siteName}, ${formatDate(report.date, 'long')}`}
          >
            <MenuRow icon={PencilLine} label="Edit report" hint="Fix typos and wrong answers" describeHint onClick={() => setPanel('edit')} />
            <MenuRow icon={UserRoundCog} label="Change report owner" hint="Assign this report to an approved account" onClick={() => setPanel('owner')} />
            <MenuRow
              icon={active ? EyeOff : Eye}
              label={active ? 'Disable report' : 'Enable report'}
              hint={active ? 'Hide it from stewards and site stats' : 'Show it to stewards again'}
              busy={toggling}
              onClick={toggle}
            />
            <MenuRow icon={Download} label="Export PDF" hint="This report only" onClick={() => setPanel('pdf')} />
            <MenuRule />
            <MenuRow
              icon={Archive}
              label="Archive report"
              hint="Take it out of the history. You can restore it."
              danger
              onClick={() => setPanel('archive')}
            />
          </Sheet>

          {panel === 'owner' && <ReportOwnerSheet report={report} onClose={close} />}

          <EditReportSheet
            open={panel === 'edit'}
            onClose={close}
            report={report}
            title={name}
            returnTo={editReturnTo}
            onSaved={() => {
              toast('Answers saved.');
              refreshSite(report.siteSlug);
              close();
            }}
          />
          <PdfSheet
            open={panel === 'pdf'}
            onClose={close}
            target={{ mode: 'single', responseId: report.id }}
            subject={`${name}, ${report.siteName}`}
          />
          <ArchiveReport
            key={report.id}
            open={panel === 'archive'}
            onClose={close}
            report={report}
            name={name}
            onDone={() => {
              setPanel(null);
              toast(`${name} archived. Restore it from Reports, Archived.`);
              refreshSite(report.siteSlug);
            }}
          />
        </>
      )}
    </>
  );
}

// #530: the picker lists people by display name, not by the order in which the accounts were made.
// A login with no person link has no name and no member number, so it sorts after named people.
function compareOwnerOptions(a: User, b: User): number {
  const nameA = a.displayName?.trim() ?? '';
  const nameB = b.displayName?.trim() ?? '';
  if (nameA || nameB) {
    if (!nameA) return 1;
    if (!nameB) return -1;
    const byName = nameA.localeCompare(nameB, 'en-CA', { sensitivity: 'base' });
    if (byName !== 0) return byName;
  }
  return (a.memberNo ?? '').localeCompare(b.memberNo ?? '')
    || a.email.localeCompare(b.email, 'en-CA', { sensitivity: 'base' });
}

// Every part is optional, so the same label works for a person and for a login with no person.
function ownerOptionLabel(user: User): string {
  return [user.displayName, user.memberNo, user.email]
    .filter((part): part is string => Boolean(part))
    .join(' · ');
}

function ReportOwnerSheet({ report, onClose }: { report: Report; onClose: () => void }) {
  const [users, setUsers] = useState<User[] | null>(null);
  const [userId, setUserId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    getAllUsers().then((accounts) => {
      if (live) setUsers(accounts.filter((account) => account.authenticated && ['admin', 'steward'].includes(account.role)).sort(compareOwnerOptions));
    }).catch(() => { if (live) setError('Accounts did not load. Close and try again.'); });
    return () => { live = false; };
  }, []);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await reassignReportOwner(report.id, userId);
      refreshSite(report.siteSlug);
      invalidate('me');
      invalidate('profile');
      toast('Report owner changed.');
      onClose();
    } catch (saveError) {
      setError(errMsg(saveError, 'The report owner was not changed. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={() => { if (!busy) onClose(); }} title="Change report owner"
      description="Q11 is a contact email. Changing it does not change the report owner.">
      <p className="mb-4 text-sm text-[var(--ink-2)]">
        The selected account can edit this report and read its hidden answers and photos.
        The previous owner loses owner access. Saved answers and dates stay unchanged.
      </p>
      <label htmlFor="report-owner" className="font-semibold">New report owner</label>
      <select id="report-owner" value={userId} onChange={(event) => setUserId(event.target.value)}
        disabled={busy || users === null} className={inputCls}>
        <option value="">{users === null ? 'Loading accounts…' : 'Select an approved account'}</option>
        {users?.map((user) => <option key={user.id} value={user.id}>{ownerOptionLabel(user)}</option>)}
      </select>
      {users?.length === 0 && <p role="status">No approved accounts are available.</p>}
      {error && <p role="alert" className="mt-3 text-[var(--clay-ink)]">{error}</p>}
      <button type="button" onClick={save} disabled={busy || !userId} className={`${btn.primary} mt-4 w-full`}>
        {busy ? 'Saving…' : 'Save report owner'}
      </button>
    </Sheet>
  );
}

/* ---------- archive one report ---------- */

function ArchiveReport({
  open,
  onClose,
  report,
  name,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  report: Report;
  name: string;
  onDone: () => void;
}) {
  const [impact, setImpact] = useState<SiteInspectionReportDeleteImpact | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!open) return;
    let live = true;
    getSiteInspectionReportDeleteImpact(report.id).then(
      (i) => live && setImpact(i),
      (e) => live && setError(errMsg(e, 'The report details didn’t load. Close and try again.')),
    );
    return () => {
      live = false;
      setImpact(null);
      setError(null);
    };
  }, [open, report.id]);

  const confirm = async () => {
    if (busy || !impact) return;
    setBusy(true);
    setError(null);
    try {
      await archiveSiteInspectionReport(report.id, reason);
      onDone();
    } catch (e) {
      setError(errMsg(e, 'The report was not archived. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Confirm
      open={open}
      onClose={onClose}
      title={`Archive ${name.toLowerCase()}?`}
      description={`It leaves ${report.siteName}’s history and every list. Its answers and photos are kept until you restore it.`}
      confirmLabel={busy ? 'Archiving' : 'Archive report'}
      busy={busy}
      ready={!!impact}
      error={error}
      onConfirm={confirm}
    >
      <ImpactList
        loading={!impact && !error}
        rows={
          impact && [
            ['Answers kept', impact.answerCount],
            ['Photos kept', impact.attachmentCount],
          ]
        }
      />
      <label htmlFor={`archive-reason-${report.id}`} className="mt-4 block text-sm font-semibold">
        Reason for archive (optional)
      </label>
      <textarea
        id={`archive-reason-${report.id}`}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        disabled={busy}
        maxLength={2000}
        rows={3}
        className={`${inputCls} mt-2`}
      />
    </Confirm>
  );
}
