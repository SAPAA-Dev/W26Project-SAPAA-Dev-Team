'use client';

import { useId, useState } from 'react';
import { ArchiveRestore, Archive, Eye, Globe, Loader2, Lock, Pencil, Plus, Trash2, type LucideIcon } from 'lucide-react';
import type { CustomFieldDefinition, CustomFieldScalar, CustomFieldType, CustomFieldVisibility, PersonActionResult, PersonType } from '@/lib/personTypes';
import { archiveFieldDefinition, listFieldDefinitions, reorderFieldDefinitions, saveFieldDefinition } from '@/utils/membership-actions';
import { useApi } from '@/app/v2/_lib/useApi';
import { btn, card, EmptyState, ErrorState, Field, fieldAria, inputCls, ListSkeleton, Sheet } from '@/app/v2/_components/flows/ui';
import { toast, Toggle } from '../shared';
import { Alert, run, TYPE_LABEL } from '../../people/bits';
import { CustomFieldInput, emptyValue, FIELD_TYPE_ICON, FIELD_TYPE_LABEL, FIELD_TYPES, isChoice } from '../../people/CustomFields';
import { KEY_PATTERN, MoveButtons, moved, refreshMembership, slug, Tag } from './common';

/* Feature 4 (custom fields): the admin decides what else SAPAA keeps about a person, who sees it, and who may edit it. */

const VISIBILITY: { value: CustomFieldVisibility; title: string; body: string; Icon: LucideIcon }[] = [
  { value: 'admin', title: 'Admin only', body: 'Only admins see it.', Icon: Lock },
  { value: 'member', title: 'The person and admins', body: 'The person sees their own value.', Icon: Eye },
  { value: 'roster', title: 'Every member', body: 'Shown in the members roster.', Icon: Globe },
];
const PERSON_TYPES = Object.keys(TYPE_LABEL) as PersonType[];

export function FieldsTab() {
  const [showArchived, setShowArchived] = useState(false);
  const defs = useApi(`membership:fields:${showArchived}`, () => listFieldDefinitions(showArchived));
  const [editing, setEditing] = useState<CustomFieldDefinition | 'new' | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const act = async (id: number, call: () => Promise<PersonActionResult>, fallback: string, message?: string) => {
    setBusyId(id);
    setError(null);
    const r = await run(call, fallback);
    setBusyId(null);
    if (!r.ok) return setError(r.error);
    if (message) toast(message);
    refreshMembership();
  };
  const move = (d: CustomFieldDefinition, dir: -1 | 1) => {
    const all = defs.data ?? [];
    const group = all.filter((x) => x.visibility === d.visibility);
    const neighbour = group[group.indexOf(d) + dir];
    if (!neighbour) return;
    return act(d.id, () => reorderFieldDefinitions(moved(all, all.indexOf(d), all.indexOf(neighbour)).map((x) => x.id)), 'The order was not saved. Try again.');
  };

  return (
    <section aria-labelledby="fields-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="fields-title" className="text-lg font-bold">
            Custom fields
          </h2>
          <p className="text-sm text-[var(--ink-2)]">Extra details SAPAA keeps about a person, such as a certification or a preferred region. Each field shows on the person’s Profile.</p>
        </div>
        <button type="button" onClick={() => setEditing('new')} className={`${btn.primary} min-h-11 px-4 text-[15px]`}>
          <Plus size={18} aria-hidden />
          New field
        </button>
      </div>
      <Toggle label="Show archived fields" hint="Archived fields keep their values but are hidden everywhere else." checked={showArchived} onChange={setShowArchived} />
      {error && <Alert>{error}</Alert>}
      {defs.error ? (
        <ErrorState title="Fields didn’t load" error={defs.error} onRetry={defs.refetch} />
      ) : !defs.data ? (
        <ListSkeleton label="Loading fields" rows={4} />
      ) : defs.data.length === 0 ? (
        <EmptyState title="No custom fields yet" body="Add a field to keep one more detail about each person.">
          <button type="button" onClick={() => setEditing('new')} className={btn.primary}>
            <Plus size={18} aria-hidden />
            New field
          </button>
        </EmptyState>
      ) : (
        VISIBILITY.map(({ value, title, Icon }) => {
          const group = defs.data!.filter((d) => d.visibility === value);
          if (group.length === 0) return null;
          return (
            <div key={value} role="group" aria-label={title}>
              <h3 className="mb-1.5 flex items-center gap-2 text-[15px] font-bold">
                <Icon size={16} aria-hidden className="text-[var(--ink-2)]" />
                {title}
              </h3>
              <ul className={`${card} divide-y divide-[var(--line)] overflow-hidden`}>
                {group.map((d, i) => {
                  const TypeIcon = FIELD_TYPE_ICON[d.fieldType];
                  return (
                    <li key={d.id} className={`flex items-start gap-3 py-3 pr-2 pl-4 ${d.archived ? 'bg-[var(--bg-sunken)]' : ''}`}>
                      <span aria-hidden className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-[var(--radius-s)] bg-[var(--bg-sunken)] text-[var(--forest)]">
                        <TypeIcon size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-semibold">{d.label}</span>
                          <span className="font-mono text-xs text-[var(--ink-2)]">{d.key}</span>
                        </p>
                        <p className="mt-1 flex flex-wrap gap-1.5">
                          <Tag>{FIELD_TYPE_LABEL[d.fieldType]}</Tag>
                          {d.required && <Tag>Required</Tag>}
                          {d.allowOther && <Tag>Allows Other</Tag>}
                          {d.memberEditable && <Tag>Member can edit</Tag>}
                          {d.appliesTo && <Tag>{d.appliesTo.map((t) => TYPE_LABEL[t]).join(', ')} only</Tag>}
                          {d.archived && <Tag tone="warn">Archived</Tag>}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center">
                        <MoveButtons name={d.label} first={i === 0} last={i === group.length - 1} busy={busyId === d.id} onUp={() => move(d, -1)} onDown={() => move(d, 1)} />
                        <button type="button" onClick={() => setEditing(d)} aria-label={`Edit ${d.label}`} className="press grid size-11 place-items-center rounded-full text-[var(--ink-2)] hover:bg-[var(--bg-sunken)] hover:text-[var(--ink)]">
                          <Pencil size={18} aria-hidden />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() =>
                            act(d.id, () => archiveFieldDefinition(d.id, !d.archived), 'The field was not changed. Try again.', d.archived ? `${d.label} restored.` : `${d.label} archived.`)
                          }
                          aria-label={`${d.archived ? 'Restore' : 'Archive'} ${d.label}`}
                          className="press grid size-11 place-items-center rounded-full text-[var(--ink-2)] hover:bg-[var(--bg-sunken)] hover:text-[var(--ink)] disabled:opacity-45"
                        >
                          {d.archived ? <ArchiveRestore size={18} aria-hidden /> : <Archive size={18} aria-hidden />}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })
      )}
      {editing && <FieldSheet def={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </section>
  );
}

function FieldSheet({ def, onClose }: { def: CustomFieldDefinition | null; onClose: () => void }) {
  const uid = useId();
  const [label, setLabel] = useState(def?.label ?? '');
  const [key, setKey] = useState(def?.key ?? '');
  const [keyTouched, setKeyTouched] = useState(false);
  const [helpText, setHelpText] = useState(def?.helpText ?? '');
  const [type, setType] = useState<CustomFieldType>(def?.fieldType ?? 'text');
  const [options, setOptions] = useState<string[]>(def?.options?.length ? def.options : ['']);
  const [visibility, setVisibility] = useState<CustomFieldVisibility>(def?.visibility ?? 'admin');
  const [memberEditable, setMemberEditable] = useState(def?.memberEditable ?? false);
  const [required, setRequired] = useState(def?.required ?? false);
  const [allowOther, setAllowOther] = useState(def?.allowOther ?? false);
  const [allTypes, setAllTypes] = useState(def ? def.appliesTo === null : true);
  const [types, setTypes] = useState<PersonType[]>(def?.appliesTo ?? PERSON_TYPES);
  const [previewValue, setPreviewValue] = useState<CustomFieldScalar>(emptyValue(type));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleaned = options.map((o) => o.trim()).filter(Boolean);
  const problems = {
    label: !label.trim() ? 'Enter a label.' : null,
    key: !KEY_PATTERN.test(key) ? 'Use 2 to 40 lowercase letters, digits or underscores, starting with a letter.' : null,
    options: isChoice(type) && (cleaned.length === 0 ? 'Add at least one option.' : new Set(cleaned).size !== cleaned.length ? 'Each option must be different.' : cleaned.length > 50 ? 'Use 50 options or fewer.' : null),
    types: !allTypes && types.length === 0 ? 'Choose at least one kind of person.' : null,
  };
  const show = (k: keyof typeof problems) => (tried ? problems[k] || null : null);
  const editable = visibility !== 'admin' && memberEditable;

  const submit = async () => {
    setTried(true);
    setError(null);
    if (Object.values(problems).some(Boolean)) return;
    setBusy(true);
    const r = await run(
      () =>
        saveFieldDefinition({
          ...(def && { id: def.id }),
          key,
          label: label.trim(),
          helpText: helpText.trim() || null,
          fieldType: type,
          options: isChoice(type) ? cleaned : [],
          required,
          allowOther: isChoice(type) && allowOther,
          visibility,
          memberEditable: editable,
          appliesTo: allTypes ? null : types,
        }),
      'The field was not saved. Try again.',
    );
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast(def ? `${label.trim()} saved.` : `${label.trim()} added.`);
    refreshMembership();
    onClose();
  };

  return (
    <Sheet
      open
      onClose={() => !busy && onClose()}
      title={def ? `Edit ${def.label}` : 'New custom field'}
      description="Choose what it asks, who sees it, and who can edit it."
      footer={
        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={busy} className={`${btn.secondary} flex-1`}>
            Cancel
          </button>
          <button type="button" onClick={submit} disabled={busy} className={`${btn.primary} flex-1`}>
            {busy && <Loader2 size={18} aria-hidden className="animate-spin" />}
            Save field
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-5 pt-1">
        <div role="group" aria-label="Preview" className="rounded-[var(--radius-m)] bg-[var(--bg-sunken)] p-4">
          <p className="mb-2 text-xs font-bold tracking-wide text-[var(--ink-2)] uppercase">Preview</p>
          <CustomFieldInput
            key={type}
            idPrefix={`${uid}-preview`}
            def={{ id: 0, label: label.trim() || 'Field label', helpText: helpText.trim() || null, fieldType: type, options: cleaned, required, allowOther: isChoice(type) && allowOther }}
            value={previewValue}
            onChange={setPreviewValue}
          />
        </div>

        <Field id={`${uid}-label`} label="Label" required error={show('label')} counter={`${label.length}/80`}>
          <input
            {...fieldAria(`${uid}-label`, show('label'))}
            value={label}
            maxLength={80}
            autoComplete="off"
            onChange={(e) => {
              setLabel(e.target.value);
              if (!def && !keyTouched) setKey(slug(e.target.value));
            }}
            className={`${inputCls} h-12`}
          />
        </Field>
        <Field id={`${uid}-key`} label="Key" required error={show('key')} hint={def ? 'The key never changes. Imports and exports use it.' : 'Made from the label. It cannot be changed later.'}>
          <input
            {...fieldAria(`${uid}-key`, show('key'), true)}
            value={key}
            maxLength={40}
            readOnly={!!def}
            autoComplete="off"
            onChange={(e) => {
              setKeyTouched(true);
              setKey(e.target.value);
            }}
            className={`${inputCls} h-12 font-mono ${def ? 'bg-[var(--bg-sunken)]!' : ''}`}
          />
        </Field>
        <Field id={`${uid}-help`} label="Help text" hint="A short line under the field." counter={`${helpText.length}/300`}>
          <input {...fieldAria(`${uid}-help`, null, true)} value={helpText} maxLength={300} autoComplete="off" onChange={(e) => setHelpText(e.target.value)} className={`${inputCls} h-12`} />
        </Field>
        <Field id={`${uid}-type`} label="Type of answer">
          <select
            {...fieldAria(`${uid}-type`)}
            value={type}
            onChange={(e) => {
              const t = e.target.value as CustomFieldType;
              setType(t);
              setPreviewValue(emptyValue(t));
            }}
            className={`${inputCls} h-12`}
          >
            {FIELD_TYPES.map((t) => (
              <option key={t} value={t}>
                {FIELD_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </Field>

        {isChoice(type) && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-[15px] font-semibold">Options</legend>
            {options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  aria-label={`Option ${i + 1}`}
                  value={o}
                  maxLength={80}
                  autoComplete="off"
                  onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setOptions([...options.slice(0, i + 1), '', ...options.slice(i + 1)]);
                    }
                  }}
                  className={`${inputCls} h-12`}
                />
                <button
                  type="button"
                  onClick={() => setOptions(options.length > 1 ? options.filter((_, j) => j !== i) : [''])}
                  aria-label={`Remove option ${i + 1}`}
                  className="press grid size-11 shrink-0 place-items-center rounded-full text-[var(--ink-2)] hover:bg-[var(--bg-sunken)]"
                >
                  <Trash2 size={18} aria-hidden />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setOptions([...options, ''])} disabled={options.length >= 50} className={`${btn.secondary} min-h-11 self-start px-4 text-[15px]`}>
              <Plus size={16} aria-hidden />
              Add an option
            </button>
            {show('options') && <Alert>{show('options') as string}</Alert>}
            <Toggle label="Let people answer “Other”" hint="Adds an Other choice with a text box (up to 80 characters), saved as “Other: their text”." checked={allowOther} onChange={setAllowOther} />
          </fieldset>
        )}

        <fieldset>
          <legend className="mb-1.5 text-[15px] font-semibold">Who sees it</legend>
          <div className="grid gap-2">
            {VISIBILITY.map(({ value, title, body, Icon }) => (
              <label
                key={value}
                className={`press flex min-h-14 cursor-pointer items-center gap-3 rounded-[var(--radius-m)] border px-3.5 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--honey)] ${
                  visibility === value ? 'border-[var(--forest)] bg-[var(--bg-sunken)]' : 'border-[var(--line)] bg-[var(--surface)]'
                }`}
              >
                <input type="radio" name={`${uid}-vis`} value={value} checked={visibility === value} onChange={() => setVisibility(value)} className="size-5 shrink-0 accent-[var(--forest)]" />
                <Icon size={18} aria-hidden className="shrink-0 text-[var(--ink-2)]" />
                <span className="min-w-0">
                  <span className="block text-[16px] font-semibold">{title}</span>
                  <span className="block text-sm text-[var(--ink-2)]">{body}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col">
          <Toggle label="Required" hint="An admin must fill it in when saving a person’s details." checked={required} onChange={setRequired} />
          <Toggle
            label="Members can edit it"
            hint={visibility === 'admin' ? 'Turn on “The person and admins” or “Every member” above first.' : 'The person changes it in Edit my details.'}
            checked={editable}
            disabled={visibility === 'admin'}
            onChange={setMemberEditable}
          />
          <Toggle label="Applies to every kind of person" hint="Turn off to limit it to individuals, households or organizations." checked={allTypes} onChange={setAllTypes} />
        </div>
        {!allTypes && (
          <fieldset>
            <legend className="mb-1.5 text-[15px] font-semibold">Applies to</legend>
            <div className="flex flex-wrap gap-2">
              {PERSON_TYPES.map((t) => (
                <label key={t} className={`press flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[15px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--honey)] ${types.includes(t) ? 'border-transparent bg-[var(--accent)] text-[var(--on-accent)]' : 'border-[var(--line)] bg-[var(--surface)]'}`}>
                  <input type="checkbox" checked={types.includes(t)} onChange={() => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])} className="sr-only" />
                  {TYPE_LABEL[t]}
                </label>
              ))}
            </div>
            {show('types') && <Alert>{show('types') as string}</Alert>}
          </fieldset>
        )}
        {error && <Alert>{error}</Alert>}
      </div>
    </Sheet>
  );
}
