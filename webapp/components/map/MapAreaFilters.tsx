'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { toggleAllCategoryValues, toggleCategoryValue } from '@/lib/map/boundaryFilters';

interface FilterSectionProps {
  label: string;
  options: readonly string[];
  selected: ReadonlySet<string> | null;
  onChange: (next: ReadonlySet<string> | null) => void;
}

function FilterSection({ label, options, selected, onChange }: FilterSectionProps) {
  const [expanded, setExpanded] = useState(true);
  const [query, setQuery] = useState('');
  const allSelected = selected === null;
  // Count only the values shown here. A shared selection can hold values from the other view.
  const selectedCount = allSelected ? options.length : options.filter((option) => selected.has(option)).length;
  const normalizedQuery = query.trim().toLowerCase();
  const visibleOptions = options.filter((option) => option.toLowerCase().includes(normalizedQuery));
  const searchLabel = searchLabelFor(label);
  // The two fixed options do not need a search box.
  const showSearch = label !== 'Status' && label !== 'Site Boundaries';

  return (
    <section className="border-b border-border-soft last:border-b-0" aria-label={label}>
      <div className="flex items-center gap-2 px-3 py-2">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm font-semibold text-brand-deep"
        >
          <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${expanded ? '' : '-rotate-90'}`} />
          <span>{label}</span>
          <span className="font-medium text-text-muted">
            {options.length === 0 ? 'None' : allSelected ? 'All' : `${selectedCount} selected`}
          </span>
        </button>
        <button
          type="button"
          aria-pressed={allSelected}
          disabled={options.length === 0}
          onClick={() => onChange(toggleAllCategoryValues(selected))}
          className="shrink-0 text-xs font-semibold text-brand-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
        >
          Select all
        </button>
      </div>
      {expanded && (
        <div className="px-3 pb-3">
          {showSearch &&<input
            type="text"
            value={query}
            aria-label={searchLabel}
            placeholder={searchLabel}
            onChange={(event) => setQuery(event.target.value)}
            className="mb-2 w-full rounded-lg border border-input-border-strong px-3 py-2 text-sm text-text-primary placeholder:text-text-muted classic-field-focus"
          />}
          <div className="max-h-40 overflow-y-auto rounded-lg border border-border-soft">
            {visibleOptions.length === 0 ? (
              <p className="px-1 py-2 text-sm text-text-muted">No matches</p>
            ) : (
              visibleOptions.map((option) => {
                const checked = selected === null || selected.has(option);
                return (
                  <label
                    key={option}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1.5 text-sm text-text-primary hover:bg-page-cream"
                  >
                    <input
                      type="checkbox"
                      className="accent-brand-primary"
                      checked={checked}
                      onChange={() => onChange(toggleCategoryValue(selected, options, option))}
                    />
                    {option}
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function searchLabelFor(label: string): string {
  if (label === 'County') return 'Search counties';
  if (label === 'Status') return 'Search statuses';
  return `Search ${label.toLowerCase()}s`;
}

interface MapAreaFiltersProps {
  types?: readonly string[];
  subtypes?: readonly string[];
  counties?: readonly string[];
  statuses?: readonly string[];
  siteBoundaries?: readonly string[];
  selectedTypes?: ReadonlySet<string> | null;
  selectedSubtypes?: ReadonlySet<string> | null;
  selectedCounties?: ReadonlySet<string> | null;
  selectedStatuses?: ReadonlySet<string> | null;
  selectedSiteBoundaries?: ReadonlySet<string> | null;
  onTypesChange?: (next: ReadonlySet<string> | null) => void;
  onSubtypesChange?: (next: ReadonlySet<string> | null) => void;
  onCountiesChange?: (next: ReadonlySet<string> | null) => void;
  onStatusesChange?: (next: ReadonlySet<string> | null) => void;
  onSiteBoundariesChange?: (next: ReadonlySet<string> | null) => void;
}

export default function MapAreaFilters({
  types = [],
  subtypes = [],
  counties = [],
  statuses = [],
  siteBoundaries = [],
  selectedTypes = null,
  selectedSubtypes = null,
  selectedCounties = null,
  selectedStatuses = null,
  selectedSiteBoundaries = null,
  onTypesChange = () => {},
  onSubtypesChange = () => {},
  onCountiesChange = () => {},
  onStatusesChange = () => {},
  onSiteBoundariesChange = () => {},
}: MapAreaFiltersProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const disabled =
    types.length === 0 &&
    subtypes.length === 0 &&
    counties.length === 0 &&
    statuses.length === 0 &&
    siteBoundaries.length === 0;

  useEffect(() => {
    if (open) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border-2 border-border-soft rounded-xl text-brand-deep font-medium hover:bg-page-cream hover:border-brand-sage transition-all shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
      >
        Filter
        <ChevronDown className="w-4 h-4" />
      </button>
      <dialog ref={dialogRef} aria-label="Filter protected areas" onCancel={(event) => { event.preventDefault(); setOpen(false); }} onClick={(event) => { if (event.target === dialogRef.current) setOpen(false); }} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm max-h-[85dvh] overflow-y-auto rounded-xl border-2 border-border-soft bg-white p-0 text-brand-deep shadow-xl backdrop:bg-black/50">
        <div className="flex items-center justify-between px-3 py-2"><h2 className="font-bold">Filter protected areas</h2><button type="button" aria-label="Close area filters" onClick={() => setOpen(false)} className="grid min-h-11 min-w-11 place-items-center"><X aria-hidden size={20} /></button></div>
        {open && <>
          {types.length > 0 && (
            <FilterSection label="Type" options={types} selected={selectedTypes} onChange={onTypesChange} />
          )}
          {subtypes.length > 0 && (
            <FilterSection
              label="Subtype"
              options={subtypes}
              selected={selectedSubtypes}
              onChange={onSubtypesChange}
            />
          )}
          {counties.length > 0 && (
            <FilterSection
              label="County"
              options={counties}
              selected={selectedCounties}
              onChange={onCountiesChange}
            />
          )}
          {statuses.length > 0 && (
            <FilterSection
              label="Status"
              options={statuses}
              selected={selectedStatuses}
              onChange={onStatusesChange}
            />
          )}
          {siteBoundaries.length > 0 && (
            <FilterSection
              label="Site Boundaries"
              options={siteBoundaries}
              selected={selectedSiteBoundaries}
              onChange={onSiteBoundariesChange}
            />
          )}
        </>}
      </dialog>
    </div>
  );
}
