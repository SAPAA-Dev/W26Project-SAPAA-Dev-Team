'use client';

import { useRef } from 'react';

/** WAI-ARIA tabs: one tab stop, arrow keys move between tabs, Home and End jump. The panel is the caller's; give it the ids below. */
export function TabBar<K extends string>({
  tabs,
  value,
  onChange,
  label,
  idPrefix,
  sticky = true,
}: {
  tabs: readonly (readonly [K, string])[];
  value: K;
  onChange: (k: K) => void;
  label: string;
  /** Tab ids are `${idPrefix}-tab-${key}`, panel ids `${idPrefix}-panel-${key}`. */
  idPrefix: string;
  sticky?: boolean;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const onKeyDown = (e: React.KeyboardEvent) => {
    const at = tabs.findIndex(([k]) => k === value);
    const next = ({ ArrowRight: (at + 1) % tabs.length, ArrowLeft: (at - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 } as Record<string, number>)[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const k = tabs[next][0];
    onChange(k);
    refs.current[k]?.focus();
  };
  return (
    <div className={sticky ? 'sticky top-0 z-10 -mx-5 bg-[var(--surface)] px-5' : ''}>
      <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="edge-fade -mx-1 flex gap-1 overflow-x-auto border-b border-[var(--line)] px-1">
        {tabs.map(([k, text]) => (
          <button
            key={k}
            ref={(el) => {
              refs.current[k] = el;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${k}`}
            aria-selected={value === k}
            aria-controls={`${idPrefix}-panel-${k}`}
            tabIndex={value === k ? 0 : -1}
            onClick={() => onChange(k)}
            className={`press -mb-px min-h-11 shrink-0 border-b-2 px-3 text-[15px] font-semibold whitespace-nowrap ${
              value === k ? 'border-[var(--forest)] text-[var(--ink)]' : 'border-transparent text-[var(--ink-2)] hover:text-[var(--ink)]'
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
