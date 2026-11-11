'use client';

import { useId, useState } from 'react';
import { Bookmark, BookmarkPlus, X } from 'lucide-react';
import { btn, inputCls } from '@/app/v2/_components/flows/ui';
import { Alert } from '../../people/bits';
import { isFiltering, NO_FILTERS, sameFilters, type PeopleFilters } from './common';

/* Feature 11 (saved views): a name and the filters, kept in this browser only (localStorage), per admin browser. */

export const VIEWS_KEY = 'sapaa:people-views';
const MAX_VIEWS = 20;
export interface SavedView {
  name: string;
  filters: PeopleFilters;
}

function readViews(): SavedView[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(VIEWS_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is SavedView => !!x && typeof x.name === 'string' && typeof x.filters === 'object' && x.filters !== null).map((x) => ({ name: x.name, filters: { ...NO_FILTERS, ...x.filters } })) : [];
  } catch {
    return [];
  }
}
const writeViews = (views: SavedView[]) => {
  try {
    localStorage.setItem(VIEWS_KEY, JSON.stringify(views));
    return true;
  } catch {
    return false;
  }
};

export function SavedViews({ filters, onPick }: { filters: PeopleFilters; onPick: (f: PeopleFilters) => void }) {
  const uid = useId();
  // Rendered only after the admin check, so never on the server; readViews also survives a missing or blocked localStorage.
  const [views, setViews] = useState<SavedView[]>(readViews);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const commit = (next: SavedView[]) => {
    if (!writeViews(next)) return setError('Views cannot be saved in this browser. Check that storage is allowed.');
    setError(null);
    setViews(next);
    return true;
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return setError('Name the view first.');
    const rest = views.filter((v) => v.name.toLowerCase() !== n.toLowerCase());
    if (rest.length >= MAX_VIEWS) return setError(`Keep at most ${MAX_VIEWS} views. Delete one first.`);
    if (commit([...rest, { name: n, filters }])) {
      setNaming(false);
      setName('');
    }
  };

  if (views.length === 0 && !isFiltering(filters) && !error) return null;

  return (
    <div role="group" aria-label="Saved views" className="mt-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-2)]">
          <Bookmark size={14} aria-hidden />
          Views
        </span>
        {views.map((v) => {
          const on = sameFilters(v.filters, filters);
          return (
            <span key={v.name} className={`inline-flex items-center rounded-full border ${on ? 'border-transparent bg-[var(--accent)] text-[var(--on-accent)]' : 'border-[var(--line)] bg-[var(--surface)]'}`}>
              <button type="button" aria-pressed={on} onClick={() => onPick(on ? NO_FILTERS : v.filters)} className="press min-h-11 rounded-full pr-1 pl-4 text-sm font-semibold">
                {v.name}
              </button>
              <button type="button" onClick={() => commit(views.filter((x) => x.name !== v.name))} aria-label={`Delete view ${v.name}`} className="press grid size-11 place-items-center rounded-full">
                <X size={15} aria-hidden />
              </button>
            </span>
          );
        })}
        {isFiltering(filters) && !naming && !views.some((v) => sameFilters(v.filters, filters)) && (
          <button type="button" onClick={() => setNaming(true)} className="press flex min-h-11 items-center gap-1.5 rounded-full border border-dashed border-[var(--ink-2)] px-3.5 text-sm font-semibold">
            <BookmarkPlus size={16} aria-hidden />
            Save view
          </button>
        )}
      </div>
      {naming && (
        <form onSubmit={save} className="flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1">
            <label htmlFor={`${uid}-name`} className="mb-1 block text-[13px] font-semibold text-[var(--ink-2)]">
              View name
            </label>
            <input id={`${uid}-name`} autoFocus value={name} maxLength={40} autoComplete="off" onChange={(e) => setName(e.target.value)} className={`${inputCls} h-11`} />
          </div>
          <button type="submit" className={`${btn.primary} min-h-11 px-4 text-[15px]`}>
            Save
          </button>
          <button type="button" onClick={() => { setNaming(false); setError(null); }} className={`${btn.secondary} min-h-11 px-4 text-[15px]`}>
            Cancel
          </button>
        </form>
      )}
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
