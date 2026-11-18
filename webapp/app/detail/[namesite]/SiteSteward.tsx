"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { UserCheck } from "lucide-react";
import {
  assignSiteSteward,
  getSiteSteward,
  searchStewards,
  StewardOption,
} from "@/utils/steward-actions";

export default function SiteSteward({ siteId, isAdmin }: { siteId: number; isAdmin: boolean }) {
  const [steward, setSteward] = useState<StewardOption | null>(null);
  // A failed lookup is not the same as no steward, so it gets its own message.
  const [loadFailed, setLoadFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StewardOption[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  // One request at a time, so a double click does not search or assign twice.
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getSiteSteward(siteId)
      .then((found) => { setSteward(found); setLoadFailed(false); })
      .catch(() => { setSteward(null); setLoadFailed(true); });
  }, [siteId]);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const found = await searchStewards(query);
      setResults(found);
      if (found.length === 0) setMessage("No people match that name.");
    } catch {
      setMessage("The search failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function assign(person: StewardOption) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await assignSiteSteward(siteId, person.id);
      if (!result.success) {
        setMessage(result.error);
        return;
      }
      setSteward(person);
      setLoadFailed(false);
      setEditing(false);
      setQuery("");
      setResults([]);
      setMessage(null);
    } catch {
      setMessage("The steward was not assigned. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-1 text-border-soft" data-testid="site-steward">
      <div className="flex items-center gap-2 text-base">
        <UserCheck className="w-5 h-5" />
        {steward ? (
          <span>
            Steward:{" "}
            <Link href={`/people/${steward.id}`} className="underline font-semibold" data-testid="site-steward-link">
              {steward.displayName}
            </Link>
          </span>
        ) : loadFailed ? (
          <span>The steward could not be loaded.</span>
        ) : (
          <span>No steward assigned</span>
        )}
        {isAdmin && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="ml-2 text-sm underline"
            data-testid="site-steward-edit"
          >
            {steward ? "Change" : "Assign steward"}
          </button>
        )}
      </div>

      {isAdmin && editing && (
        <div className="mt-2 bg-white text-brand-deep rounded-xl p-3 shadow-lg max-w-sm">
          <form onSubmit={search} className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search people by name"
              aria-label="Search people by name"
              className="flex-1 border border-input-border-strong rounded-lg px-2 py-1 text-sm"
              data-testid="site-steward-search"
            />
            <button type="submit" disabled={busy} className="text-sm font-semibold px-2 disabled:opacity-60">Search</button>
            <button type="button" onClick={() => setEditing(false)} className="text-sm px-2">Cancel</button>
          </form>
          {results.length > 0 && (
            <ul className="mt-2 divide-y divide-border-soft">
              {results.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => assign(p)}
                    disabled={busy}
                    className="w-full text-left text-sm py-1.5 hover:bg-page-cream disabled:opacity-60"
                  >
                    {p.displayName}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {message && <p className="mt-2 text-sm text-red-700" role="alert">{message}</p>}
        </div>
      )}
    </div>
  );
}
