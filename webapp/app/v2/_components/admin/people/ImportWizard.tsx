'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, CircleCheck, FileUp, Loader2, TriangleAlert } from 'lucide-react';
import { edmontonToday } from '@/lib/dates';
import type { ImportDecision, ImportMapping, ImportPreview, ImportPreviewRow, ImportResult } from '@/lib/personTypes';
import { commitImport, listFieldDefinitions, previewImport } from '@/utils/membership-actions';
import { useApi } from '@/app/v2/_lib/useApi';
import { btn, Field, fieldAria, inputCls, Sheet } from '@/app/v2/_components/flows/ui';
import { plural, toast } from '../shared';
import { Alert, run } from '../../people/bits';
import { Tag } from '../membership/common';
import { refreshPeople } from './common';

/* Feature 10 (CSV import): file, then match columns, then preview each row, then the result. Nothing is stored before the last step. */

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 2000;
const PAGE = 100;
const BASE_TARGETS: [string, string][] = [
  ['ignore', 'Skip this column'],
  ['display_name', 'Name shown'],
  ['first_name', 'First name'],
  ['last_name', 'Last name'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['person_type', 'Type of person'],
  ['membership_level', 'Membership level'],
  ['next_pay_due', 'Membership expires'],
  ['address_street', 'Street address'],
  ['address_city', 'City'],
  ['address_province', 'Province or state'],
  ['address_postal_code', 'Postal code'],
  ['address_country', 'Country'],
  ['pronouns', 'Pronouns'],
  ['biography', 'Biography'],
  ['field:area_org', 'Area or organization'],
  ['note', 'Comment (saved as a private note)'],
];
const YEAR = /^membership_year:(\d{4})$/;
const targetName = (t: string) => (YEAR.test(t) ? `Membership year ${t.slice(-4)}` : t);
type Step = 'file' | 'map' | 'preview' | 'result';
const STEP_TITLE: Record<Step, string> = { file: 'Choose a file', map: 'Match the columns', preview: 'Check the rows', result: 'Import finished' };
const NAME_TARGETS = ['display_name', 'first_name', 'last_name'];

export function ImportWizard({ onClose }: { onClose: () => void }) {
  const uid = useId();
  const defs = useApi('membership:fields:false', () => listFieldDefinitions(false));
  const [step, setStep] = useState<Step>('file');
  const [file, setFile] = useState<{ name: string; csv: string } | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [auto, setAuto] = useState<ImportMapping>({});
  const [mapping, setMapping] = useState<ImportMapping>({});
  const [decisions, setDecisions] = useState<Record<number, ImportDecision>>({});
  const [limit, setLimit] = useState(PAGE);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Each step moves focus to its heading, so a keyboard or screen reader user lands on the new content.
  useEffect(() => heading.current?.focus(), [step]);

  // 1.0.7 FA-10: a column named like a year (2025, 2026) is matched to that year's membership. A few nearby years are always offered.
  const thisYear = Number(edmontonToday().slice(0, 4)); // the Edmonton year, as on the server
  const years = [...new Set([
    ...[-2, -1, 0, 1].map((offset) => thisYear + offset),
    ...[...Object.values(mapping), ...Object.values(auto)].flatMap((target) => YEAR.test(target) ? [Number(target.slice(-4))] : []),
  ])].sort((left, right) => left - right);
  const targets: [string, string][] = [
    ...BASE_TARGETS,
    ...years.map((y): [string, string] => [`membership_year:${y}`, `Membership year ${y}`]),
    ...(defs.data ?? []).filter((d) => d.key !== 'area_org').map((d): [string, string] => [`field:${d.key}`, `Custom: ${d.label}`]),
  ];
  const targetLabel = (t: string) => targets.find(([k]) => k === t)?.[1] ?? targetName(t);

  const choose = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    if (f.size > MAX_BYTES) return setError('The file must be 2 MB or smaller.');
    if (f.size === 0) return setError('The file is empty.');
    setBusy(true);
    let csv: string;
    try {
      csv = await f.text();
    } catch {
      setBusy(false);
      return setError('The file could not be read. Choose it again.');
    }
    const r = await run(() => previewImport({ filename: f.name, csv }), 'The file could not be checked. Try again.');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (r.data.totalRows > MAX_ROWS) return setError(`The file has ${r.data.totalRows.toLocaleString('en-CA')} rows. Import at most ${MAX_ROWS.toLocaleString('en-CA')} at a time.`);
    setFile({ name: f.name, csv });
    setPreview(r.data);
    setAuto(r.data.mapping);
    setMapping(r.data.mapping);
    setStep('map');
  };

  const toPreview = async () => {
    if (!file) return;
    setError(null);
    if (!Object.values(mapping).some((t) => NAME_TARGETS.includes(t))) return setError('Match at least one column to a name: Name shown, First name or Last name.');
    setBusy(true);
    const r = await run(() => previewImport({ filename: file.name, csv: file.csv, mapping }), 'The rows could not be checked. Try again.');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setPreview(r.data);
    setDecisions(Object.fromEntries(r.data.rows.map((row) => [row.row, start(row)])));
    setLimit(PAGE);
    setStep('preview');
  };

  const rows = preview?.rows ?? [];
  const counts = { create: 0, update: 0, skip: 0, errors: rows.filter((r) => r.errors.length).length };
  for (const r of rows) counts[decisions[r.row]?.action ?? 'skip']++;
  // 1.0.7 F2: an Update whose person is not chosen yet blocks the import.
  const unchosen = rows.filter((r) => decisions[r.row]?.action === 'update' && !decisions[r.row].personId).map((r) => r.row);

  const doCommit = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    const r = await run(() => commitImport({ filename: file.name, csv: file.csv, mapping, decisions: rows.map((row) => decisions[row.row] ?? { row: row.row, action: 'skip' as const }) }), 'The import did not finish. Try again.');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setResult(r.data);
    refreshPeople();
    toast(`Import finished: ${r.data.created} created, ${r.data.updated} updated.`);
    setStep('result');
  };

  const back = () => {
    setError(null);
    setStep(step === 'preview' ? 'map' : 'file');
  };
  const footer =
    step === 'file' ? undefined : step === 'result' ? (
      <button type="button" onClick={onClose} className={`${btn.primary} w-full`}>
        Done
      </button>
    ) : (
      <div className="flex gap-3">
        <button type="button" onClick={back} disabled={busy} className={`${btn.secondary} flex-1`}>
          Back
        </button>
        {step === 'map' ? (
          <button type="button" onClick={toPreview} disabled={busy} className={`${btn.primary} flex-1`}>
            {busy && <Loader2 size={18} aria-hidden className="animate-spin" />}
            Preview rows
          </button>
        ) : (
          <button type="button" onClick={doCommit} disabled={busy || counts.create + counts.update === 0 || unchosen.length > 0} className={`${btn.primary} flex-1`}>
            {busy && <Loader2 size={18} aria-hidden className="animate-spin" />}
            Import {plural(counts.create + counts.update, 'person', 'people')}
          </button>
        )}
      </div>
    );

  return (
    <Sheet open onClose={() => !busy && onClose()} title="Import people from CSV" description={`Step ${['file', 'map', 'preview', 'result'].indexOf(step) + 1} of 4`} footer={footer}>
      <div className="flex flex-col gap-4 pt-1">
        <h3 ref={heading} tabIndex={-1} className="text-[17px] font-bold outline-none">
          {STEP_TITLE[step]}
        </h3>

        {step === 'file' && (
          <>
            <p className="text-[15px] text-[var(--ink-2)]">
              Use a spreadsheet saved as CSV, with the column names in the first row. Columns named like a year (2025, 2026) become that year’s membership, and a Comments column becomes a private note. Up to {MAX_ROWS.toLocaleString('en-CA')} rows and 2 MB. Nothing is saved until you have checked every row.
            </p>
            <Field id={`${uid}-file`} label="CSV file">
              <input
                {...fieldAria(`${uid}-file`)}
                type="file"
                accept=".csv,text/csv"
                disabled={busy}
                onChange={(e) => void choose(e.target.files?.[0])}
                className={`${inputCls} h-auto py-2.5 file:mr-3 file:rounded-full file:border-0 file:bg-[var(--bg-sunken)] file:px-4 file:py-2 file:font-semibold`}
              />
            </Field>
            {busy && (
              <p role="status" className="flex items-center gap-2 text-[15px] text-[var(--ink-2)]">
                <Loader2 size={16} aria-hidden className="animate-spin" />
                Reading the file
              </p>
            )}
          </>
        )}

        {step === 'map' && preview && (
          <>
            <p className="text-[15px] text-[var(--ink-2)]">
              <FileUp size={15} aria-hidden className="mr-1.5 inline" />
              {file?.name}, {plural(preview.totalRows, 'row')}. Columns marked Detected were matched by name. Change any that are wrong.
            </p>
            <ul className="divide-y divide-[var(--line)] rounded-[var(--radius-m)] border border-[var(--line)]">
              {preview.columns.map((c, i) => {
                const t = mapping[i] ?? 'ignore';
                const detected = auto[i] && auto[i] !== 'ignore' && auto[i] === t;
                return (
                  <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 p-3">
                    <span className="min-w-32 flex-1">
                      <span className="block text-[15px] font-semibold break-words">{c || `Column ${i + 1}`}</span>
                      {detected && <Tag>Detected</Tag>}
                    </span>
                    <select
                      aria-label={`${c || `Column ${i + 1}`} goes to`}
                      value={t}
                      onChange={(e) => setMapping({ ...mapping, [i]: e.target.value })}
                      className={`${inputCls} h-11 w-full sm:w-56`}
                    >
                      {targets.map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {step === 'preview' && preview && (
          <>
            <p className="text-[15px]" aria-live="polite">
              <strong className="num">{counts.create}</strong> to create, <strong className="num">{counts.update}</strong> to update, <strong className="num">{counts.skip}</strong> to skip.
            </p>
            {counts.errors > 0 && (
              <p role="alert" className="flex items-start gap-1.5 text-[15px] font-semibold text-[var(--clay-ink)]">
                <TriangleAlert size={16} aria-hidden className="mt-0.5 shrink-0" />
                {plural(counts.errors, 'row')} {counts.errors === 1 ? 'has' : 'have'} a problem and will be skipped.
              </p>
            )}
            {unchosen.length > 0 && (
              <p role="alert" className="text-[15px] font-semibold text-[var(--clay-ink)]">
                Choose the person to update for {unchosen.length === 1 ? 'row' : 'rows'} {unchosen.join(', ')}.
              </p>
            )}
            {rows.some((r) => r.duplicates.length > 0) && (
              <button
                type="button"
                onClick={() => setDecisions((d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, rows.find((r) => r.row === Number(k))?.duplicates.length ? { row: v.row, action: 'skip' as const } : v])))}
                className={`${btn.secondary} min-h-11 self-start px-4 text-[15px]`}
              >
                Skip all possible duplicates
              </button>
            )}
            <ul aria-label="Rows to import" className="divide-y divide-[var(--line)] rounded-[var(--radius-m)] border border-[var(--line)]">
              {rows.slice(0, limit).map((r) => (
                <RowItem key={r.row} r={r} d={decisions[r.row] ?? { row: r.row, action: 'skip' }} onChange={(d) => setDecisions({ ...decisions, [r.row]: d })} targetLabel={targetLabel} />
              ))}
            </ul>
            {rows.length > limit && (
              <button type="button" onClick={() => setLimit(limit + PAGE)} className={`${btn.secondary} min-h-11 self-start px-4 text-[15px]`}>
                Show {Math.min(PAGE, rows.length - limit)} more rows
              </button>
            )}
          </>
        )}

        {step === 'result' && result && (
          <>
            <p className="flex items-center gap-2 text-[16px] font-semibold">
              <CircleCheck size={20} aria-hidden className="text-[var(--st-recent-ink)]" />
              {result.created} created, {result.updated} updated, {result.skipped} skipped.
            </p>
            {result.failed.length > 0 && (
              <div role="alert" className="rounded-[var(--radius-m)] border border-[var(--line)] p-3">
                <p className="text-[15px] font-semibold text-[var(--clay-ink)]">{plural(result.failed.length, 'row')} could not be imported.</p>
                <ul className="mt-1 text-[15px]">
                  {result.failed.map((f) => (
                    <li key={f.row}>
                      Row {f.row}: {f.error}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
        {error && <Alert>{error}</Alert>}
      </div>
    </Sheet>
  );
}

// The server suggests Update only for one clear match and lists that person first (1.0.7 F2).
const start = (r: ImportPreviewRow): ImportDecision =>
  r.errors.length ? { row: r.row, action: 'skip' } : r.suggested === 'update' && r.duplicates[0] ? { row: r.row, action: 'update', personId: r.duplicates[0].id } : { row: r.row, action: r.suggested === 'update' ? 'skip' : r.suggested };

/** `warnings` (1.0.7 F9, e.g. an email shared with another row) is sent by previewImport but not yet on the shared type. */
type PreviewRow = ImportPreviewRow & { warnings?: string[] };

function RowItem({ r, d, onChange, targetLabel }: { r: PreviewRow; d: ImportDecision; onChange: (d: ImportDecision) => void; targetLabel: (t: string) => string }) {
  const entries = Object.entries(r.values).filter(([, v]) => v).slice(0, 8);
  const bad = r.errors.length > 0;
  return (
    <li className={`flex flex-col gap-2 p-3 ${bad ? 'bg-[var(--bg-sunken)]' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="num text-sm font-bold text-[var(--ink-2)]">Row {r.row}</p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={`Action for row ${r.row}`}
            value={d.action}
            disabled={bad}
            onChange={(e) => {
              const action = e.target.value as ImportDecision['action'];
              // With more than one candidate the admin picks the person; nothing is chosen for them (1.0.7 F2).
              onChange(action === 'update' ? { row: r.row, action, personId: d.personId ?? (r.duplicates.length === 1 ? r.duplicates[0].id : undefined) } : { row: r.row, action });
            }}
            className={`${inputCls} h-11 w-40`}
          >
            <option value="create">Create</option>
            <option value="skip">Skip</option>
            {r.duplicates.length > 0 && <option value="update">Update existing</option>}
          </select>
        </div>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[15px]">
        {entries.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-[var(--ink-2)]">{targetLabel(k)}</dt>
            <dd className="break-words">{v}</dd>
          </div>
        ))}
      </dl>
      {!bad && (r.effects ?? []).length > 0 && (
        <ul aria-label={`What importing row ${r.row} will do`} className="flex flex-col gap-0.5 rounded-[var(--radius-s)] bg-[var(--bg-sunken)] px-2.5 py-2 text-sm">
          {r.effects.map((e) => (
            <li key={e} className="flex items-start gap-1.5">
              <ArrowRight size={14} aria-hidden className="mt-0.5 shrink-0 text-[var(--ink-2)]" />
              {e}
            </li>
          ))}
        </ul>
      )}
      {bad && (
        <ul className="text-sm font-semibold text-[var(--clay-ink)]">
          {r.errors.map((e) => (
            <li key={e} className="flex items-start gap-1.5">
              <TriangleAlert size={14} aria-hidden className="mt-0.5 shrink-0" />
              {e}
            </li>
          ))}
        </ul>
      )}
      {r.warnings?.length ? (
        <p className="flex flex-wrap gap-1.5">
          {r.warnings.map((w) => (
            <Tag key={w} tone="warn">
              {w}
            </Tag>
          ))}
        </p>
      ) : null}
      {r.duplicates.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="flex flex-wrap gap-1.5">
            {r.duplicates.map((x) => (
              <Tag key={x.id} tone="warn">
                Possible duplicate: {x.displayName} ({x.memberNo}), {x.reason}
              </Tag>
            ))}
          </p>
          {d.action === 'update' && r.duplicates.length > 1 && (
            <select aria-label={`Person to update for row ${r.row}`} value={d.personId ?? ''} onChange={(e) => onChange({ row: r.row, action: 'update', personId: Number(e.target.value) })} className={`${inputCls} h-11`}>
              <option value="" disabled>
                Choose the person
              </option>
              {r.duplicates.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.displayName} ({x.memberNo})
                </option>
              ))}
            </select>
          )}
        </div>
      )}
    </li>
  );
}
