'use client';
/* eslint-disable @next/next/no-img-element -- Private file and local blob previews cannot use the public image optimizer. */

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { FileText, Loader2, Plus, Trash2, X, ZoomIn } from 'lucide-react';
import { api, ApiError } from '@/lib/api/v1/client';
import type { CertificateEntry, CertificateReviewInput, CertificationType } from '@/lib/api/v1/types';
import { CERTIFICATE_EXTENSIONS, CERTIFICATE_MAX_BYTES, certificateDetails, certificateExtension, certificateReviewInput } from '@/lib/certificates';
import { formatDate } from '@/lib/dates';
import { btn, card, ErrorState, Field, fieldAria, inputCls, SectionTitle, Sheet, SHEET_MOTION, useDialog } from '../flows/ui';

type Option = CertificationType & { organizationName: string };
type Preview = { url: string; contentType: string };
type Viewing = Preview & { entry: CertificateEntry; opener: HTMLButtonElement };
const STATUS = { pending: 'Waiting for review', approved: 'Approved', rejected: 'Rejected' };

export function Certificates({ personId }: { personId?: number }) {
  return <CertificatePanel key={personId ?? 'mine'} personId={personId} />;
}

function CertificatePanel({ personId }: { personId?: number }) {
  const [entries, setEntries] = useState<CertificateEntry[] | null>(null);
  const [options, setOptions] = useState<Option[]>([]);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [viewing, setViewing] = useState<Viewing | null>(null);
  const [removing, setRemoving] = useState<{ entry: CertificateEntry; opener: HTMLButtonElement } | null>(null);
  const [removed, setRemoved] = useState(false);
  const [reviewing, setReviewing] = useState<{ entry: CertificateEntry; opener: HTMLButtonElement } | null>(null);
  const panel = useRef<HTMLElement>(null);
  const identifier = useId();

  useEffect(() => {
    let active = true;
    Promise.all([api.certificates(personId), personId === undefined ? api.certificateOptions() : Promise.resolve([])]).then(
      ([certificates, types]) => { if (active) { setEntries(certificates); setOptions(types); } },
      (failure) => { if (active) setLoadError(failure instanceof Error ? failure : new Error('Certificates did not load.')); },
    );
    return () => { active = false; };
  }, [personId, attempt]);

  function uploaded(entry: CertificateEntry) {
    setEntries((current) => [entry, ...(current ?? [])]);
    setSaved(true);
    setRemoved(false);
    setUploadOpen(false);
  }

  return (
    <section ref={panel} tabIndex={-1} aria-labelledby={`${identifier}-heading`} className="mt-6 space-y-3">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <SectionTitle id={`${identifier}-heading`}>Certificates</SectionTitle>
        {personId === undefined && entries !== null && options.length > 0 && !loadError && (
          <button type="button" onClick={() => { setSaved(false); setRemoved(false); setUploadOpen(true); }} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
            <Plus size={16} aria-hidden />Add certificate
          </button>
        )}
      </div>
      <p className="text-sm text-[var(--ink-2)]">Certificate files and details are visible only to the owner and admins.</p>
      {saved && <p role="status" className="text-sm font-semibold">Certificate submitted. Waiting for review.</p>}
      {removed && <p role="status" className="text-sm font-semibold">Certificate permanently deleted.</p>}
      {loadError ? <ErrorState title="Certificates did not load" error={loadError} onRetry={() => { setLoadError(null); setEntries(null); setAttempt((value) => value + 1); }} /> :
        entries === null ? <p role="status">Loading certificates</p> : <>
          {entries.length === 0 ? <div className={`${card} p-4 text-[15px] text-[var(--ink-2)]`}>No certificates uploaded.</div> :
            <ul className={`${card} divide-y divide-[var(--line)]`}>
              {entries.map((entry) => <CertificateCard key={entry.id} entry={entry}
                onReview={(opener) => setReviewing({ entry, opener })}
                onView={(preview, opener) => setViewing({ ...preview, entry, opener })}
                onRemove={(opener) => { setSaved(false); setRemoved(false); setRemoving({ entry, opener }); }} />)}
            </ul>}
          {personId === undefined && options.length === 0 && <p>No certificate types are available. Ask an admin to add a type.</p>}
        </>}
      <Sheet open={uploadOpen} onClose={() => { if (!uploading) setUploadOpen(false); }} closeOnBackdrop={!uploading}
        title="Add certificate" description="Upload your certificate and enter its details for admin review.">
        {uploadOpen && <CertificateUploadForm options={options} onUploaded={uploaded} onBusy={setUploading} onCancel={() => setUploadOpen(false)} />}
      </Sheet>
      {viewing && <CertificateViewer preview={viewing} onClose={() => { setViewing(null); viewing.opener.focus(); }} />}
      {reviewing && <CertificateReviewModal entry={reviewing.entry}
        onClose={() => { const opener = reviewing.opener; setReviewing(null); requestAnimationFrame(() => opener.focus()); }}
        onReviewed={(updated) => {
          setEntries((current) => current?.map((entry) => entry.id === updated.id ? updated : entry) ?? []);
          setSaved(false);
        }} />}
      {removing && <CertificateDeleteConfirm entry={removing.entry}
        onClose={() => { const opener = removing.opener; setRemoving(null); requestAnimationFrame(() => opener.focus()); }}
        onDeleted={() => {
          setEntries((current) => current?.filter((entry) => entry.id !== removing.entry.id) ?? []);
          setRemoving(null);
          setRemoved(true);
          requestAnimationFrame(() => panel.current?.focus());
        }} />}
    </section>
  );
}

function CertificateCard({ entry, onView, onRemove, onReview }: {
  entry: CertificateEntry; onView: (preview: Preview, opener: HTMLButtonElement) => void; onRemove: (opener: HTMLButtonElement) => void;
  onReview: (opener: HTMLButtonElement) => void;
}) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    const controller = new AbortController();
    api.previewCertificate(entry.id, controller.signal).then((file) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(file);
      setPreview({ url: objectUrl, contentType: file.type });
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [entry.id, attempt]);

  return (
    <li className="flex items-start gap-4 p-4 sm:gap-5 sm:p-5">
      <div className="min-w-0 flex-1 space-y-2 break-words">
        <div><p className="text-[16px] font-bold">{entry.typeName}</p>
          <p className="text-sm text-[var(--ink-2)]">{entry.organizationName}</p></div>
        {entry.status !== 'pending' || entry.canReview ? <button type="button" onClick={(event) => onReview(event.currentTarget)}
          className="press inline-flex min-h-11 items-center rounded-full bg-[var(--bg-sunken)] px-3 text-[13px] font-semibold underline underline-offset-2"
          aria-label={`${STATUS[entry.status]}: ${entry.typeName}`}>{STATUS[entry.status]}</button> :
          <p className="inline-flex rounded-full bg-[var(--bg-sunken)] px-2.5 py-1 text-[13px] font-semibold">{STATUS[entry.status]}</p>}
        <dl className="space-y-1 text-sm">
          <div><dt className="inline text-[var(--ink-2)]">Issuer: </dt><dd className="inline">{entry.issuer}</dd></div>
          <div><dt className="inline text-[var(--ink-2)]">Issue date: </dt><dd className="inline">{formatDate(entry.issueDate)}</dd></div>
          <div><dt className="inline text-[var(--ink-2)]">Expiry date: </dt><dd className="inline">{entry.expiryDate ? formatDate(entry.expiryDate) : 'No expiry date'}</dd></div>
        </dl>
        <div className="flex flex-wrap items-center gap-x-4">
          <a href={`/api/v1/me/certificates/${entry.id}/file`} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-2">
            Download {entry.originalFileName}
          </a>
          <button type="button" onClick={(event) => onRemove(event.currentTarget)} aria-label={`Delete ${entry.originalFileName}`}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--clay-ink)] underline underline-offset-2">
            <Trash2 size={16} aria-hidden />Delete
          </button>
        </div>
      </div>
      <div className="w-20 shrink-0 space-y-1.5 md:w-24">
        {error ? <div className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-[var(--radius-m)] border border-[var(--line)] bg-[var(--bg-sunken)] p-2 text-center text-xs">
          <FileText size={24} aria-hidden />
          <p>Preview unavailable</p>
          <button type="button" className="min-h-11 font-semibold underline" aria-label={`Retry preview of ${entry.originalFileName}`}
            onClick={() => { setError(false); setPreview(null); setAttempt((value) => value + 1); }}>Retry</button>
        </div> : <button type="button" aria-label={`View ${entry.originalFileName}`} disabled={!preview}
          onClick={(event) => { if (preview) onView(preview, event.currentTarget); }}
          className="group relative block h-28 w-20 overflow-hidden rounded-[var(--radius-m)] border border-[var(--line)] bg-[var(--bg-sunken)] hover:border-[var(--forest)] md:h-[134px] md:w-24">
          {preview ? <CertificateFile preview={preview} title={entry.originalFileName} thumbnail onError={() => setError(true)} /> :
            <span role="status" aria-label={`Loading preview of ${entry.originalFileName}`} className="grid size-full place-items-center"><Loader2 size={22} aria-hidden className="animate-spin" /></span>}
          {preview && <span className="absolute right-1 bottom-1 rounded-full bg-[var(--canopy)] p-1 text-[var(--birch)]"><ZoomIn size={16} aria-hidden /></span>}
        </button>}
        <p className="text-center text-[11px] font-semibold text-[var(--ink-2)]">{entry.originalFileName.toLowerCase().endsWith('.pdf') ? 'PDF' : 'Image'}</p>
      </div>
    </li>
  );
}

function CertificateFile({ preview, title, thumbnail = false, onError }: { preview: Preview; title: string; thumbnail?: boolean; onError?: () => void }) {
  if (preview.contentType === 'application/pdf') {
    return <iframe title={thumbnail ? `${title} thumbnail` : `${title} preview`} aria-hidden={thumbnail || undefined}
      tabIndex={thumbnail ? -1 : undefined} referrerPolicy="no-referrer" onError={onError}
      src={`${preview.url}#page=1&toolbar=${thumbnail ? '0' : '1'}&navpanes=0&view=FitH`}
      className={thumbnail ? 'pointer-events-none h-[700px] w-[500px] origin-top-left scale-[0.16] border-0 bg-white md:scale-[0.192]' : 'h-[58dvh] min-h-72 w-full rounded-[var(--radius-m)] border border-[var(--line)] bg-white'} />;
  }
  return <img src={preview.url} alt={thumbnail ? '' : title} onError={onError} draggable={false}
    className={thumbnail ? 'pointer-events-none size-full object-cover' : 'mx-auto max-h-[70dvh] max-w-full rounded-[var(--radius-m)] object-contain'} />;
}

function CertificateViewer({ preview, onClose }: { preview: Viewing; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useDialog(dialog, true);
  function close() { dialog.current?.close(); onClose(); }
  return <dialog ref={dialog} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === dialog.current) close(); }}
    className={`m-auto max-h-[94dvh] w-[calc(100%_-_24px)] max-w-5xl overflow-hidden rounded-[var(--radius-l)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-xl backdrop:bg-[rgba(10,24,16,0.65)] open:flex open:flex-col ${SHEET_MOTION}`}>
    <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--line)] p-4 sm:px-6">
      <div className="min-w-0 break-words"><h2 id={titleId} className="text-xl font-bold">{preview.entry.typeName}</h2>
        <p className="text-sm text-[var(--ink-2)]">{preview.entry.organizationName} · {preview.entry.originalFileName}</p></div>
      <button type="button" onClick={close} aria-label="Close certificate preview"
        className="press grid size-12 shrink-0 place-items-center rounded-full border-2 border-[var(--sage)] bg-[var(--canopy)] text-[var(--birch)] hover:bg-[var(--forest)]">
        <X size={24} aria-hidden />
      </button>
    </div>
    <div className="min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5">
      <CertificateFile preview={preview} title={preview.entry.originalFileName} />
      <a href={`/api/v1/me/certificates/${preview.entry.id}/file`} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-2">Download {preview.entry.originalFileName}</a>
    </div>
  </dialog>;
}

export function CertificateReviewModal({ entry, memberName, onClose, onReviewed }: {
  entry: CertificateEntry; memberName?: string; onClose: () => void; onReviewed: (entry: CertificateEntry) => void;
}) {
  const [current, setCurrent] = useState(entry);
  const [notes, setNotes] = useState('');
  const [savingStatus, setSavingStatus] = useState<CertificateReviewInput['status'] | null>(null);
  const busy = savingStatus !== null;
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const submitting = useRef(false);
  const errorMessage = useRef<HTMLParagraphElement>(null);
  const identifier = useId();
  const canReview = current.status === 'pending' && current.canReview;

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    const controller = new AbortController();
    api.previewCertificate(entry.id, controller.signal).then((file) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(file);
      setPreview({ url: objectUrl, contentType: file.type });
    }).catch(() => { if (active) setPreviewError(true); });
    return () => { active = false; controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [entry.id, attempt]);

  async function review(status: CertificateReviewInput['status']) {
    if (submitting.current) return;
    setError(null);
    try {
      const input = certificateReviewInput({ status, notes });
      if (status === 'approved' && current.expiryRequired && !current.expiryDate) {
        throw new Error('Expiry date is required. Approval is blocked.');
      }
      submitting.current = true;
      setSavingStatus(status);
      const updated = { ...current, ...await api.reviewCertificate(current.id, input) };
      setCurrent(updated);
      setSaved(true);
      onReviewed(updated);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The review was not saved. Try again.');
      requestAnimationFrame(() => errorMessage.current?.focus());
    } finally {
      submitting.current = false;
      setSavingStatus(null);
    }
  }

  return <Sheet open onClose={() => { if (!submitting.current) onClose(); }} closeOnBackdrop={!busy}
    title="Certificate review" description={`${current.typeName} · ${current.organizationName}`}
    footer={<div className="flex flex-wrap gap-3 pb-1">
      {canReview && <>
        <button type="button" onClick={() => review('approved')} disabled={busy} className={`${btn.primary} flex-1`}>
          {savingStatus === 'approved' && <Loader2 size={18} aria-hidden className="animate-spin" />}{savingStatus === 'approved' ? 'Approving…' : 'Approve'}
        </button>
        <button type="button" onClick={() => review('rejected')} disabled={busy} className={`${btn.secondary} flex-1 text-[var(--clay-ink)]!`}>
          {savingStatus === 'rejected' && <Loader2 size={18} aria-hidden className="animate-spin" />}{savingStatus === 'rejected' ? 'Rejecting…' : 'Reject'}
        </button>
      </>}
      <button type="button" onClick={onClose} disabled={busy} className={btn.secondary}>Done</button>
    </div>}>
    <div aria-busy={busy} className="space-y-4">
      {saved && <p role="status" className="font-semibold">Certificate {current.status}.</p>}
      <dl className="space-y-1 break-words text-sm">
        {memberName && <div><dt className="inline text-[var(--ink-2)]">Member: </dt><dd className="inline">{memberName}</dd></div>}
        <div><dt className="inline text-[var(--ink-2)]">Status: </dt><dd className="inline font-semibold">{STATUS[current.status]}</dd></div>
        <div><dt className="inline text-[var(--ink-2)]">Issuer: </dt><dd className="inline">{current.issuer}</dd></div>
        <div><dt className="inline text-[var(--ink-2)]">Issue date: </dt><dd className="inline">{formatDate(current.issueDate)}</dd></div>
        <div><dt className="inline text-[var(--ink-2)]">Expiry date: </dt><dd className="inline">{current.expiryDate ? formatDate(current.expiryDate) : 'No expiry date'}</dd></div>
        {current.status !== 'pending' && <>
          <div><dt className="inline text-[var(--ink-2)]">Reviewed by: </dt><dd className="inline">{current.reviewerName ?? 'Not recorded'}</dd></div>
          <div><dt className="inline text-[var(--ink-2)]">Review time: </dt><dd className="inline">{current.reviewedAt ? <time dateTime={current.reviewedAt}>{new Date(current.reviewedAt).toLocaleString('en-CA')}</time> : 'Not recorded'}</dd></div>
          <div><dt className="inline text-[var(--ink-2)]">Notes: </dt><dd className="inline whitespace-pre-wrap">{current.reviewNotes || 'No notes'}</dd></div>
        </>}
      </dl>
      {previewError ? <div className="space-y-2"><p>Preview unavailable. You can try again or download the file.</p>
        <button type="button" className={btn.secondary} onClick={() => { setPreviewError(false); setPreview(null); setAttempt((value) => value + 1); }}>Retry preview</button>
      </div> : preview ? <CertificateFile preview={preview} title={current.originalFileName} onError={() => setPreviewError(true)} /> : <p role="status">Loading certificate preview</p>}
      <a href={`/api/v1/me/certificates/${current.id}/file`} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-2">Download {current.originalFileName}</a>
      {canReview && <>
        {current.expiryRequired && !current.expiryDate && <p className="text-sm font-semibold text-[var(--clay-ink)]">Expiry date is required. Approval is blocked. The owner must upload a certificate with an expiry date.</p>}
        <Field id={`${identifier}-notes`} label="Review notes" hint="A reason is required to reject a certificate. The owner can read these notes.">
          <textarea {...fieldAria(`${identifier}-notes`, null, true)} className={`${inputCls} min-h-28 py-2`} value={notes} maxLength={4000}
            disabled={busy} onChange={(event) => setNotes(event.target.value)} />
        </Field>
      </>}
      {error && <p ref={errorMessage} tabIndex={-1} role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">{error}</p>}
    </div>
  </Sheet>;
}

function CertificateDeleteConfirm({ entry, onClose, onDeleted }: { entry: CertificateEntry; onClose: () => void; onDeleted: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => { cancel.current?.focus(); }, []);

  async function remove() {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      await api.deleteCertificate(entry.id);
      onDeleted();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 404) onDeleted();
      else setError(failure instanceof Error ? failure.message : 'The certificate could not be deleted. Try again.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return <Sheet open onClose={() => { if (!submitting.current) onClose(); }} closeOnBackdrop={!busy}
    title="Delete certificate?" description="This certificate, its uploaded file and review status will be permanently deleted. This cannot be undone."
    footer={<div className="flex flex-wrap gap-3 pb-3">
      <button ref={cancel} type="button" onClick={onClose} disabled={busy} className={`${btn.secondary} flex-1`}>Cancel</button>
      <button type="button" onClick={() => void remove()} disabled={busy}
        className="press inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[var(--radius-m)] bg-[var(--clay-ink)] px-5 text-[16px] font-bold text-[var(--surface)] disabled:opacity-45">
        {busy ? <Loader2 size={18} aria-hidden className="animate-spin" /> : <Trash2 size={18} aria-hidden />}
        {busy ? 'Deleting…' : 'Delete permanently'}
      </button>
    </div>}>
    <div className={`${card} space-y-1 break-words p-4 text-sm`}>
      <p className="text-[16px] font-bold">{entry.typeName}</p><p>{entry.organizationName}</p>
      <p>File: {entry.originalFileName}</p><p>Issuer: {entry.issuer}</p>
      <p>Issue date: {formatDate(entry.issueDate)}</p>
      <p>Expiry date: {entry.expiryDate ? formatDate(entry.expiryDate) : 'No expiry date'}</p>
      <p className="font-semibold">{STATUS[entry.status]}</p>
    </div>
    {error && <p role="alert" className="mt-3 text-sm font-semibold text-[var(--clay-ink)]">{error}</p>}
  </Sheet>;
}

function CertificateUploadForm({ options, onUploaded, onBusy, onCancel }: {
  options: Option[]; onUploaded: (entry: CertificateEntry) => void; onBusy: (busy: boolean) => void; onCancel: () => void;
}) {
  const [typeId, setTypeId] = useState('');
  const [issuer, setIssuer] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const errorMessage = useRef<HTMLParagraphElement>(null);
  const identifier = useId();
  const selected = options.find((option) => String(option.id) === typeId);
  const previewUrl = preview?.url;
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  function chooseFile(next: File | null) {
    setFile(next);
    setPreview(null);
    setError(null);
    if (next && certificateExtension(next.type) && next.size > 0 && next.size <= CERTIFICATE_MAX_BYTES) {
      setPreview({ url: URL.createObjectURL(next), contentType: next.type });
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    setError(null);
    try {
      if (!selected) throw new Error('Choose a certificate type.');
      const details = certificateDetails({ issuer, issueDate, expiryDate }, selected.expiryRequired);
      if (!file || !certificateExtension(file.type)) throw new Error('Choose a PDF, JPEG, PNG or WebP file.');
      if (!file.size || file.size > CERTIFICATE_MAX_BYTES) throw new Error('Choose a non-empty file of at most 15 MiB.');
      submitting.current = true;
      setBusy(true);
      onBusy(true);
      const path = await api.uploadCertificate(file);
      const entry = await api.submitCertificate({ typeId: selected.id, ...details, path, originalFileName: file.name });
      onUploaded(entry);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The certificate was not saved. Try again.');
      requestAnimationFrame(() => errorMessage.current?.focus());
    } finally {
      submitting.current = false;
      setBusy(false);
      onBusy(false);
    }
  }

  return <form onSubmit={submit} noValidate aria-busy={busy} className="space-y-4">
    <p className="text-sm text-[var(--ink-2)]">Each upload is a new entry for review. An older approval is kept.</p>
    <Field id={`${identifier}-type`} label="Certificate type" required>
      <select {...fieldAria(`${identifier}-type`)} autoFocus className={`${inputCls} min-h-12`} value={typeId} disabled={busy}
        onChange={(event) => setTypeId(event.target.value)}>
        <option value="">Choose a type</option>
        {options.map((option) => <option key={option.id} value={option.id}>{option.name} · {option.organizationName}</option>)}
      </select>
    </Field>
    <Field id={`${identifier}-issuer`} label="Issuer" required>
      <input {...fieldAria(`${identifier}-issuer`)} className={`${inputCls} min-h-12`} value={issuer} maxLength={200} disabled={busy}
        onChange={(event) => setIssuer(event.target.value)} />
    </Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id={`${identifier}-issue`} label="Issue date" required>
        <input {...fieldAria(`${identifier}-issue`)} type="date" className={`${inputCls} min-h-12`} value={issueDate} disabled={busy}
          onChange={(event) => setIssueDate(event.target.value)} />
      </Field>
      <Field id={`${identifier}-expiry`} label="Expiry date" required={selected?.expiryRequired}
        hint={selected?.expiryRequired ? 'This type requires an expiry date.' : 'Optional for a type with no required expiry date.'}>
        <input {...fieldAria(`${identifier}-expiry`, null, true)} type="date" className={`${inputCls} min-h-12`} value={expiryDate} disabled={busy}
          onChange={(event) => setExpiryDate(event.target.value)} />
      </Field>
    </div>
    <Field id={`${identifier}-file`} label="Certificate file" required hint="PDF, JPEG, PNG or WebP. At most 15 MiB.">
      <input {...fieldAria(`${identifier}-file`, null, true)} type="file" accept={Object.keys(CERTIFICATE_EXTENSIONS).join(',')}
        className={`${inputCls} min-h-12 py-2`} disabled={busy} onChange={(event) => chooseFile(event.target.files?.[0] ?? null)} />
    </Field>
    {preview && <div className="space-y-2"><p className="text-sm font-semibold">File preview</p>
      <CertificateFile preview={preview} title={file?.name ?? 'Selected certificate'} />
      <a href={preview.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-2">Open file in a new tab</a>
    </div>}
    {error && <p ref={errorMessage} tabIndex={-1} role="alert" className="text-sm font-semibold text-[var(--clay-ink)]">{error}</p>}
    <div className="sticky bottom-0 -mx-5 flex flex-wrap gap-3 border-t border-[var(--line)] bg-[var(--surface)] px-5 py-3">
      <button type="submit" aria-disabled={busy} className={`${btn.primary} flex-1 aria-disabled:opacity-45`}>{busy && <Loader2 size={18} aria-hidden className="animate-spin" />}{busy ? 'Uploading…' : 'Upload certificate'}</button>
      <button type="button" onClick={onCancel} disabled={busy} className={btn.secondary}>Cancel</button>
    </div>
  </form>;
}
