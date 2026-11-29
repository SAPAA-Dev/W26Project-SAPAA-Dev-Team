"use client";

import React, { useEffect, useRef, useState } from "react";
import { Gauge, TriangleAlert } from "lucide-react";
import {
  getSitePriority,
  saveSitePriorityScores,
  SitePriority as SitePriorityData,
} from "@/utils/site-priority-actions";
import {
  computeVisitPriority,
  PRIORITY_MAX,
  PRIORITY_SCORE_LABELS,
  PRIORITY_SCORE_MAX,
  PRIORITY_SCORE_MIN,
  PriorityScores,
} from "@/lib/sitePriority";

const SCORE_KEYS = Object.keys(PRIORITY_SCORE_LABELS) as Array<keyof PriorityScores>;
const SCORE_VALUES = Array.from({ length: PRIORITY_SCORE_MAX - PRIORITY_SCORE_MIN + 1 }, (_, i) => PRIORITY_SCORE_MIN + i);

// Both site pages draw this on a dark header, so it uses the Boreal colours directly.
// The classic header lightens to #356B43, so small text is birch, or sits on a canopy tint.
const quietButton =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-boreal-sage/50 px-4 text-sm font-semibold text-boreal-birch transition-colors hover:bg-boreal-canopy/50 disabled:opacity-60";

export default function SitePriority({ siteId, isAdmin }: { siteId: number; isAdmin: boolean }) {
  const [data, setData] = useState<SitePriorityData | null>(null);
  // A failed lookup is not the same as a site with no scores, so it gets its own message.
  const [loadFailed, setLoadFailed] = useState(false);
  // #628: editing before the scores load would start from a blank form and overwrite them.
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<keyof PriorityScores, string>>({ abuses: "", biological: "", time: "" });
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // One request at a time, so a double click does not save twice.
  // The ref closes the gap before React re-renders with busy = true (QA S5-PRI-14).
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const headingRef = useRef<HTMLParagraphElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  // The edit button and the form replace each other, so focus must be moved by hand.
  // The ref stops the first render from taking focus away from the page.
  const wasEditing = useRef(false);

  useEffect(() => {
    if (editing) headingRef.current?.focus();
    else if (wasEditing.current) editButtonRef.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  useEffect(() => {
    getSitePriority(siteId)
      .then((found) => { setData(found); setLoadFailed(found === null); })
      .catch(() => { setData(null); setLoadFailed(true); })
      .finally(() => setLoaded(true));
  }, [siteId]);

  function startEditing() {
    const scores = data?.scores;
    setDraft({
      abuses: scores ? String(scores.abuses) : "",
      biological: scores ? String(scores.biological) : "",
      time: scores ? String(scores.time) : "",
    });
    setMessage(null);
    setSaved(false);
    setEditing(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const result = await saveSitePriorityScores(siteId, {
        abuses: draft.abuses === "" ? null : Number(draft.abuses),
        biological: draft.biological === "" ? null : Number(draft.biological),
        time: draft.time === "" ? null : Number(draft.time),
      });
      if (!result.success) {
        setMessage(result.error);
        return;
      }
      setData(result.priority);
      setLoadFailed(false);
      setEditing(false);
      setSaved(true);
    } catch {
      setMessage("The scores were not saved. Try again.");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  const draftTotal = SCORE_KEYS.every((key) => draft[key] !== "")
    ? computeVisitPriority({ abuses: Number(draft.abuses), biological: Number(draft.biological), time: Number(draft.time) })
    : null;

  return (
    <div className="mt-2 text-boreal-birch" data-testid="site-priority">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Gauge className="h-5 w-5 shrink-0 text-boreal-sage" aria-hidden />
        {data?.priority != null ? (
          <span className="text-base">
            To-visit priority{" "}
            <span className="text-xl font-bold tabular-nums" data-testid="site-priority-value">{data.priority}</span>
            <span> of {PRIORITY_MAX}</span>
          </span>
        ) : loadFailed ? (
          <span className="text-base">The to-visit priority could not be loaded.</span>
        ) : (
          <span className="text-base">To-visit priority not scored yet</span>
        )}
        {isAdmin && loaded && !editing && !loadFailed && (
          <button ref={editButtonRef} type="button" onClick={startEditing} className={quietButton} data-testid="site-priority-edit">
            {data?.scores ? "Edit scores" : "Score site"}
          </button>
        )}
      </div>

      {saved && (
        <p role="status" className="ml-8 mt-1 text-sm font-semibold" data-testid="site-priority-saved">
          Saved.
        </p>
      )}

      {data?.needsReassessment && (
        <p className="ml-8 mt-1 flex w-fit items-center gap-1.5 rounded-lg bg-boreal-canopy/50 px-2.5 py-1 text-sm font-semibold text-boreal-honey" data-testid="site-priority-reminder">
          <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden />
          These points were saved more than a year ago. Reassess them.
        </p>
      )}

      {data?.scores && !editing && (
        <ul className="ml-8 mt-2 flex flex-wrap gap-1.5 text-sm" data-testid="site-priority-scores">
          {SCORE_KEYS.map((key) => (
            <li key={key} className="rounded-full bg-boreal-canopy/50 px-2.5 py-1 text-boreal-sage">
              {PRIORITY_SCORE_LABELS[key]}: <span className="font-semibold tabular-nums text-boreal-birch">{data.scores![key]}</span>
            </li>
          ))}
        </ul>
      )}

      {data?.savedBy && (
        <p className="ml-8 mt-1.5 text-xs" data-testid="site-priority-saved-by">
          Scored by {data.savedBy}
        </p>
      )}

      {isAdmin && editing && (
        <form
          onSubmit={save}
          aria-label="To-visit priority scores"
          className="mt-3 max-w-md rounded-2xl border border-white/15 bg-boreal-canopy/85 p-4 shadow-xl backdrop-blur-md"
        >
          <div className="flex items-baseline justify-between gap-3">
            <p ref={headingRef} tabIndex={-1} className="text-sm font-semibold">Score each from {PRIORITY_SCORE_MIN} (lowest) to {PRIORITY_SCORE_MAX} (highest)</p>
            <p className="shrink-0 text-sm text-boreal-sage" aria-live="polite">
              Total <span className="text-lg font-bold tabular-nums text-boreal-birch">{draftTotal ?? "–"}</span> of {PRIORITY_MAX}
            </p>
          </div>

          {SCORE_KEYS.map((key) => (
            <fieldset key={key} className="mt-3">
              <legend className="text-sm text-boreal-sage">{PRIORITY_SCORE_LABELS[key]}</legend>
              <div className="mt-1.5 grid grid-cols-6 gap-1 rounded-xl bg-white/5 p-1" data-testid={`site-priority-input-${key}`}>
                {SCORE_VALUES.map((n) => (
                  <label key={n} className="relative">
                    <input
                      type="radio"
                      name={`site-priority-${key}`}
                      value={n}
                      checked={draft[key] === String(n)}
                      onChange={() => setDraft({ ...draft, [key]: String(n) })}
                      className="peer sr-only"
                    />
                    <span className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg text-[15px] font-semibold tabular-nums text-boreal-birch transition-colors hover:bg-white/10 peer-checked:bg-boreal-birch peer-checked:text-boreal-canopy peer-focus-visible:ring-2 peer-focus-visible:ring-boreal-honey">
                      {n}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}

          <div className="mt-4 flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-boreal-honey px-5 text-sm font-bold text-boreal-canopy transition-opacity hover:opacity-90 disabled:opacity-60"
              data-testid="site-priority-save"
            >
              {busy ? "Saving…" : "Save scores"}
            </button>
            {/* #628: a save cannot be stopped, so Cancel waits for it; its error then shows in this form. */}
            <button type="button" onClick={() => setEditing(false)} disabled={busy} className={quietButton}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {message && (
        <p className="mt-2 w-fit max-w-md rounded-lg bg-boreal-canopy px-2.5 py-1 text-sm font-semibold text-boreal-clay" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
