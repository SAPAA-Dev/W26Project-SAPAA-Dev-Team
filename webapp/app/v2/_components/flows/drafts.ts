'use client';

import { useMemo, useSyncExternalStore } from 'react';
import type { SiteSummary } from '@/lib/api/v1/types';

/** localStorage key prefix. The Sites home lists these for its "Resume draft" banner. */
export const DRAFT_PREFIX = 'boreal-draft:';

export type DraftAnswer = string | string[] | boolean;

/** Keep siteName, sectionIndex, sectionCount and updatedAt: the Sites home reads them. */
export interface Draft {
  siteName: string;
  /** 0-based section the steward was on (never the review step). */
  sectionIndex: number;
  sectionCount: number;
  /** Question id -> answer. "<id>_other" keys hold the free text for an "Other" choice. */
  answers: Record<string, DraftAnswer>;
  /** The steward agreed to the "Before you go" safety card. */
  accepted: boolean;
  /** Epoch milliseconds. */
  updatedAt: number;
}

export interface DraftEntry {
  slug: string;
  siteName: string;
  sectionIndex?: number;
  sectionCount?: number;
  updatedAt?: number;
}

type DraftSite = Pick<SiteSummary, 'id' | 'name' | 'slug'>;
type DraftSnapshot = { boreal: [string, string | null][]; classic: DraftEntry[] };
const EMPTY_SNAPSHOT = '{"boreal":[],"classic":[]}';

const isDraft = (d: unknown): d is Draft =>
  !!d && typeof d === 'object' && typeof (d as Draft).siteName === 'string' && typeof (d as Draft).answers === 'object';

export function readDraft(slug: string, userId: string): Draft | null {
  try {
    const d: unknown = JSON.parse(localStorage.getItem(DRAFT_PREFIX + userId + ':' + slug) ?? 'null');
    return isDraft(d) ? d : null;
  } catch {
    return null; // no storage (server render, private mode) or an unreadable draft
  }
}

/** False when storage is blocked or full, so the form can say the draft is not saved. */
export function writeDraft(slug: string, draft: Draft, userId: string): boolean {
  try {
    localStorage.setItem(DRAFT_PREFIX + userId + ':' + slug, JSON.stringify(draft));
    emit();
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(slug: string, userId: string) {
  try {
    localStorage.removeItem(DRAFT_PREFIX + userId + ':' + slug);
    emit();
  } catch {
    // nothing stored, nothing to clear
  }
}

// Writes in this tab do not fire 'storage', so subscribers are told directly.
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener('storage', cb);
  window.addEventListener('pageshow', cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', cb);
    window.removeEventListener('pageshow', cb);
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasClassicDraft(raw: string | null): boolean {
  if (raw === null) return false;
  try {
    const draft: unknown = JSON.parse(raw);
    if (!isRecord(draft)) return false;
    const answers = draft.version === 1 ? draft.responses : 'version' in draft ? null : draft;
    return isRecord(answers) && (
      draft.hasAccepted === true || Object.keys(answers).some((key) => /^\d+(_comm)?$/.test(key))
    );
  } catch {
    return false;
  }
}

// A string snapshot compares by value, so React only re-renders when a draft changes.
function snapshot(userId?: string, sites?: readonly DraftSite[]): string {
  if (!userId) return EMPTY_SNAPSHOT;
  const prefix = DRAFT_PREFIX + userId + ':';
  const classicPrefix = `inspection-draft-${userId}-`;
  try {
    const keys = Object.keys(localStorage);
    const visibleSlugs = sites && new Set(sites.map(({ slug }) => slug));
    const boreal = keys
      .filter((key) => key.startsWith(prefix))
      .map((key) => key.slice(prefix.length))
      .filter((slug) => !visibleSlugs || visibleSlugs.has(slug))
      .map((slug) => [slug, localStorage.getItem(prefix + slug)]);
    const classicKeys = new Set(keys.filter((key) => key.startsWith(classicPrefix)));
    const classic = (sites ?? []).flatMap(({ id, name, slug }) => {
      const key = classicPrefix + id;
      return classicKeys.has(key) && hasClassicDraft(localStorage.getItem(key)) ? [{ siteName: name, slug }] : [];
    });
    return JSON.stringify({ boreal, classic });
  } catch {
    return EMPTY_SNAPSHOT;
  }
}

/** Drafts owned by this account, newest first. Empty during the server render. */
export function useDrafts(userId?: string, sites?: readonly DraftSite[]): DraftEntry[] {
  const raw = useSyncExternalStore(subscribe, () => snapshot(userId, sites), () => EMPTY_SNAPSHOT);
  return useMemo(() => {
    const { boreal, classic } = JSON.parse(raw) as DraftSnapshot;
    const out = new Map<string, DraftEntry>();
    for (const [slug, json] of boreal) {
      try {
        const d: unknown = JSON.parse(json ?? 'null');
        if (isDraft(d)) out.set(slug, { ...d, slug });
      } catch {
        // skip a draft that cannot be read
      }
    }
    for (const draft of classic) out.set(draft.slug, draft);
    return [...out.values()].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  }, [raw]);
}
