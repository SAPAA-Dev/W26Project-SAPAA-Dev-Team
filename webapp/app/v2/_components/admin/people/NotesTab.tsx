'use client';

import { useId, useState } from 'react';
import { Loader2, Pencil, Pin, PinOff, Plus, Trash2 } from 'lucide-react';
import type { PersonActionResult, PersonNote } from '@/lib/personTypes';
import { addNote, deleteNote, listNotes, updateNote } from '@/utils/membership-actions';
import { useApi } from '@/app/v2/_lib/useApi';
import { btn, EmptyState, ErrorState, Field, fieldAria, inputCls, ListSkeleton, SectionTitle } from '@/app/v2/_components/flows/ui';
import { formatDate } from '@/app/v2/_components/flows/format';
import { toast } from '../shared';
import { Alert, run } from '../../people/bits';

/* Feature 6 (admin notes): private to admins, pinned notes first. Members never see them. */

const MAX = 2000;
const NOTE_BTN = 'press grid size-11 place-items-center rounded-full text-[var(--ink-2)] hover:bg-[var(--bg-sunken)] hover:text-[var(--ink)] disabled:opacity-45';

export function NotesTab({ personId, readOnly }: { personId: number; readOnly: boolean }) {
  const uid = useId();
  const key = `admin:person:${personId}:notes`;
  const notes = useApi(key, () => listNotes(personId));
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<number | null>(null);

  const sorted = [...(notes.data ?? [])].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));
  const act = async (id: number, call: () => Promise<PersonActionResult>, fallback: string, done?: string) => {
    setBusy(id);
    setError(null);
    const r = await run(call, fallback);
    setBusy(null);
    if (!r.ok) return setError(r.error);
    if (done) toast(done);
    notes.refetch();
    return true;
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return setError('Write the note first.');
    setAdding(true);
    setError(null);
    const r = await run(() => addNote(personId, draft.trim()), 'The note was not saved. Try again.');
    setAdding(false);
    if (!r.ok) return setError(r.error);
    setDraft('');
    toast('Note added.');
    notes.refetch();
  };
  const saveEdit = async (n: PersonNote) => {
    if (!text.trim()) return setError('A note cannot be empty. Delete it instead.');
    if (await act(n.id, () => updateNote(n.id, { body: text.trim() }), 'The note was not saved. Try again.', 'Note saved.')) setEditing(null);
  };

  return (
    <section aria-labelledby={`${uid}-notes`} className="flex flex-col gap-4">
      <div>
        <SectionTitle id={`${uid}-notes`}>Admin notes</SectionTitle>
        <p className="text-sm text-[var(--ink-2)]">Only admins can read these. The person and other members never see them.</p>
      </div>
      {!readOnly && (
        <form onSubmit={add} noValidate className="flex flex-col gap-3">
          <Field id={`${uid}-new`} label="New note" counter={`${draft.length}/${MAX}`}>
            <textarea {...fieldAria(`${uid}-new`)} value={draft} maxLength={MAX} rows={3} disabled={adding} onChange={(e) => setDraft(e.target.value)} className={`${inputCls} py-2.5`} />
          </Field>
          <button type="submit" disabled={adding || !draft.trim()} className={`${btn.primary} self-start`}>
            {adding ? <Loader2 size={18} aria-hidden className="animate-spin" /> : <Plus size={18} aria-hidden />}
            Add note
          </button>
        </form>
      )}
      {error && <Alert>{error}</Alert>}
      {notes.error ? (
        <ErrorState title="Notes didn’t load" error={notes.error} onRetry={notes.refetch} />
      ) : !notes.data ? (
        <ListSkeleton label="Loading notes" rows={2} />
      ) : sorted.length === 0 ? (
        <EmptyState title="No notes yet" body="Write down anything the next admin should know." />
      ) : (
        <ul className="flex flex-col gap-2">
          {sorted.map((n) => (
            <li key={n.id} className={`rounded-[var(--radius-m)] border p-3 ${n.pinned ? 'border-[var(--honey)] bg-[var(--surface)]' : 'border-[var(--line)] bg-[var(--bg)]'}`}>
              {editing === n.id ? (
                <div className="flex flex-col gap-2">
                  <Field id={`${uid}-e${n.id}`} label="Edit note" counter={`${text.length}/${MAX}`}>
                    <textarea {...fieldAria(`${uid}-e${n.id}`)} value={text} maxLength={MAX} rows={4} onChange={(e) => setText(e.target.value)} className={`${inputCls} py-2.5`} />
                  </Field>
                  <div className="flex gap-2">
                    <button type="button" disabled={busy === n.id} onClick={() => saveEdit(n)} className={`${btn.primary} min-h-11 px-4 text-[15px]`}>
                      Save note
                    </button>
                    <button type="button" onClick={() => setEditing(null)} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-[15px] break-words whitespace-pre-wrap">{n.body}</p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-[var(--ink-2)]">
                      {n.pinned && <span className="font-semibold text-[var(--st-due-ink)]">Pinned. </span>}
                      {n.createdByEmail ?? 'An admin'}, {formatDate(n.createdAt)}
                    </p>
                    {!readOnly && (
                      <div className="flex">
                        <button type="button" disabled={busy === n.id} onClick={() => act(n.id, () => updateNote(n.id, { pinned: !n.pinned }), 'The note was not changed. Try again.')} aria-label={n.pinned ? 'Unpin note' : 'Pin note'} className={NOTE_BTN}>
                          {n.pinned ? <PinOff size={18} aria-hidden /> : <Pin size={18} aria-hidden />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(n.id);
                            setText(n.body);
                            setError(null);
                          }}
                          aria-label="Edit note"
                          className={NOTE_BTN}
                        >
                          <Pencil size={18} aria-hidden />
                        </button>
                        <button type="button" disabled={busy === n.id} onClick={() => act(n.id, () => deleteNote(n.id), 'The note was not deleted. Try again.', 'Note deleted.')} aria-label="Delete note" className={`${NOTE_BTN} hover:text-[var(--clay-ink)]`}>
                          <Trash2 size={18} aria-hidden />
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
