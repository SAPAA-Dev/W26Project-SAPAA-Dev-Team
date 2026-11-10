import { createServerSupabase } from '@/utils/supabase/server';

// Service-role client. Only call it after requireCaller() has passed.
export const db = createServerSupabase;

const PAGE_SIZE = 1000; // PostgREST max_rows

type Page = PromiseLike<{ data: unknown; error: { message: string } | null }>;

/** Reads every row past the PostgREST row limit. `page` must build a fresh query each call. */
export async function fetchAll<T>(page: (from: number, to: number) => Page): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const chunk = (data ?? []) as T[];
    rows.push(...chunk);
    if (chunk.length < PAGE_SIZE) return rows;
  }
}

const SCORES: Record<string, number> = { excellent: 4, good: 3, fair: 2, poor: 1 };

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Excellent'];

/** Maps a naturalness answer ("Excellent", "Good", ..., or a bare 1-4 from older reports) to its 1-4 score. */
export function naturalnessOf(value: string | null | undefined): { score: number; label: string } | null {
  const label = value?.trim();
  if (label && /^[1-4]$/.test(label)) return { score: Number(label), label: LABELS[Number(label)] }; // F012
  const match = label?.toLowerCase().match(/excellent|good|fair|poor/);
  return label && match ? { score: SCORES[match[0]], label } : null;
}

// Question ids are form schema and change only when an admin edits the form; every read used to
// wait on this lookup before its real query. A failed lookup is not kept.
// ponytail: per-instance 60 s memo; an admin's form edit can take up to a minute to reach the summaries.
const QUESTION_TTL = 60_000;
const questionMemo = new Map<string, { at: number; ids: Promise<number[]> }>();

/** Ids of the questions whose key starts with `prefix` (Q31 naturalness, Q13 steward name). */
export function questionIds(prefix: string): Promise<number[]> {
  const hit = questionMemo.get(prefix);
  if (hit && Date.now() - hit.at < QUESTION_TTL) return hit.ids;
  const ids = Promise.resolve(db().from('questions').select('id').like('"question key"', `${prefix}%`)).then(
    ({ data, error }) => {
      if (error) throw new Error(error.message);
      return (data ?? []).map((row: { id: number }) => row.id);
    }
  );
  questionMemo.set(prefix, { at: Date.now(), ids });
  ids.catch(() => questionMemo.delete(prefix));
  return ids;
}

export const naturalnessQuestionIds = () => questionIds('Q31');

/**
 * Questions whose answers identify a person: emergency details (Q02), email (Q11), steward name (Q12),
 * guest names (Q13), phone (Q14) and non-public details (Q83). A token (US 6.0.2) never reads them.
 */
export const PERSONAL_QUESTIONS = ['Q02', 'Q11', 'Q12', 'Q13', 'Q14', 'Q83'];
export const personalQuestionIds = () => Promise.all(PERSONAL_QUESTIONS.map(questionIds)).then((all) => all.flat());

/** A report's date: inspection_date, else the day it was created. */
export function reportDate(row: { inspection_date: string | null; created_at: string | null }): string | null {
  return row.inspection_date ?? row.created_at?.slice(0, 10) ?? null;
}

export function daysSince(date: string | null): number | null {
  if (!date) return null;
  return Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000));
}
