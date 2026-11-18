'use client';

import { useRef, useState, type FormEvent } from 'react';
import { ACCESS_TERM_MAX_LENGTH, accessTermError, type AccessTerms, type SaveAccessTermsResult } from '@/lib/accessTerms';

interface TermsEditorProps {
  initialTerms: AccessTerms;
  initialVersion: number;
  onSave: (expectedVersion: number, terms: AccessTerms) => Promise<SaveAccessTermsResult>;
}

export default function TermsEditor({ initialTerms, initialVersion, onSave }: TermsEditorProps) {
  const [firstTerm, setFirstTerm] = useState(initialTerms[0]);
  const [secondTerm, setSecondTerm] = useState(initialTerms[1]);
  const [version, setVersion] = useState(initialVersion);
  const [errors, setErrors] = useState<[string | null, string | null]>([null, null]);
  const [message, setMessage] = useState<{ type: 'saved' | 'failed'; text: string } | null>(null);
  const [reloadRequired, setReloadRequired] = useState(false);
  const [saving, setSaving] = useState(false);

  const firstInput = useRef<HTMLTextAreaElement>(null);
  const secondInput = useRef<HTMLTextAreaElement>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    const invalid: [string | null, string | null] = [accessTermError(firstTerm, 'first'), accessTermError(secondTerm, 'second')];
    setErrors(invalid);
    if (invalid[0] || invalid[1]) {
      (invalid[0] ? firstInput : secondInput).current?.focus();
      return;
    }
    if (reloadRequired) return;

    setSaving(true);
    try {
      const result = await onSave(version, [firstTerm.trim(), secondTerm.trim()]);
      if (!result.success) {
        setMessage({ type: 'failed', text: result.error });
        setReloadRequired(result.reloadRequired === true);
      } else {
        setVersion(result.version);
        setMessage({ type: 'saved', text: 'The terms were saved.' });
      }
    } catch {
      setMessage({ type: 'failed', text: 'The save could not be confirmed. Reload this page.' });
      setReloadRequired(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div>
        <label htmlFor="access-term-one" className="mb-2 block font-semibold">Access term 1</label>
        <textarea id="access-term-one" ref={firstInput} maxLength={ACCESS_TERM_MAX_LENGTH} rows={6} value={firstTerm} disabled={saving}
          onChange={(event) => { setFirstTerm(event.target.value); setErrors((current) => [null, current[1]]); setMessage(null); }} aria-invalid={!!errors[0] || undefined}
          aria-describedby={errors[0] ? 'access-term-one-error' : undefined}
          className="w-full rounded-xl border-2 border-input-border-strong aria-[invalid=true]:border-error bg-white p-3 text-text-primary classic-field-focus" />
        {errors[0] && <p id="access-term-one-error" role="alert" className="text-error">{errors[0]}</p>}
      </div>
      <div>
        <label htmlFor="access-term-two" className="mb-2 block font-semibold">Access term 2</label>
        <textarea id="access-term-two" ref={secondInput} maxLength={ACCESS_TERM_MAX_LENGTH} rows={8} value={secondTerm} disabled={saving}
          onChange={(event) => { setSecondTerm(event.target.value); setErrors((current) => [current[0], null]); setMessage(null); }} aria-invalid={!!errors[1] || undefined}
          aria-describedby={errors[1] ? 'access-term-two-error' : undefined}
          className="w-full rounded-xl border-2 border-input-border-strong aria-[invalid=true]:border-error bg-white p-3 text-text-primary classic-field-focus" />
        {errors[1] && <p id="access-term-two-error" role="alert" className="text-error">{errors[1]}</p>}
      </div>
      {message && <p role={message.type === 'failed' ? 'alert' : 'status'} className={message.type === 'failed' ? 'text-error' : undefined}>{message.text}</p>}
      {reloadRequired && <p><a href="/admin/access-terms" className="font-semibold text-brand-deep underline">Reload page</a></p>}
      <button type="submit" disabled={saving || reloadRequired} className="rounded-xl bg-brand-deep px-5 py-3 font-semibold text-white classic-field-focus disabled:opacity-50">
        {saving ? 'Saving…' : 'Save terms'}
      </button>
    </form>
  );
}
