'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowUpRight, Bird, BookOpen, Footprints, History, Leaf, Ruler, type LucideIcon } from 'lucide-react';
import { formatBundledText, getDefaultSiteAbout, SAPAA_GENERAL, SAPAA_LIST_URL } from '@/lib/sapaa/siteInfo';
import { siteAboutSourceUrl, type HighlightKind, type SiteAbout } from '@/lib/sapaa/siteAbout';
import { fmtDate, HEADING } from '../sites/ui';

const ICON: Record<HighlightKind, LucideIcon> = {
  area: Ruler,
  habitat: Leaf,
  wildlife: Bird,
  access: Footprints,
  history: History,
};

const CARD = 'reveal mt-4 rounded-[var(--radius-l)] border border-[var(--line)] bg-[var(--surface)]';
// .eyebrow is honey, too light for small text on a light card; the due ink is the honey that passes 4.5:1.
const EYEBROW = { color: 'var(--st-due-ink)' };
const LINK =
  'press inline-flex min-h-11 items-center gap-1 text-[15px] font-bold text-[var(--ink)] underline-offset-4 hover:underline';

function OutLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
      <ArrowUpRight size={16} aria-hidden className="text-[var(--ink-2)]" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

/** Four lines on a phone, with a toggle only when the text really runs longer. */
function Summary({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const ro = new ResizeObserver(() => setLong(el.scrollHeight > el.clientHeight + 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, text]);
  return (
    <>
      <p ref={ref} id={id} className={`mt-2 text-[15px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere] ${open ? '' : 'line-clamp-4'}`}>
        {text}
      </p>
      {(long || open) && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="press -mt-1 min-h-11 text-[15px] font-semibold text-[var(--ink-2)] underline underline-offset-4 hover:text-[var(--ink)]"
        >
          {open ? 'Show less' : 'Show more'}
        </button>
      )}
    </>
  );
}

export default function SapaaAbout({
  siteName,
  hasArea = false,
  aboutArea,
}: {
  siteName: string;
  hasArea?: boolean;
  aboutArea: SiteAbout | null;
}) {
  const info = aboutArea ?? getDefaultSiteAbout(siteName, hasArea);

  if (!info)
    return (
      <section aria-labelledby="sapaa-about" className={`${CARD} flex gap-3 px-4 py-4`}>
        <BookOpen size={20} aria-hidden className="mt-0.5 shrink-0 text-[var(--moss)]" />
        <div className="min-w-0">
          <p id="sapaa-about" className="eyebrow" style={EYEBROW}>
            From SAPAA Stewards
          </p>
          <p className="mt-1.5 text-[14px] leading-snug text-[var(--ink-2)]">
            SAPAA’s website has no page for this site yet. {formatBundledText(SAPAA_GENERAL.summary.split('. ')[0])}.
          </p>
          <OutLink href={SAPAA_LIST_URL}>Browse SAPAA’s protected areas</OutLink>
        </div>
      </section>
    );

  const sourceLink = siteAboutSourceUrl(info.sourceUrl);
  if (!info.summary && !info.highlights.length && !info.sourceName && !sourceLink && !info.lastChecked) return null;
  return (
    <section aria-labelledby="sapaa-about" className={`${CARD} px-5 pt-5 pb-4`}>
      {info.sourceName && <p className="eyebrow [overflow-wrap:anywhere]" style={EYEBROW}>From {info.sourceName}</p>}
      <h2 id="sapaa-about" style={HEADING} className="mt-1.5 text-lg leading-tight font-bold">
        About this area
      </h2>
      {info.summary && <Summary text={info.summary} />}

      {info.highlights.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2.5">
          {info.highlights.map((highlight, index) => {
            const Icon = ICON[highlight.kind];
            return (
              <li key={index} className="flex gap-2.5 text-[14px] leading-snug text-[var(--ink-2)] [overflow-wrap:anywhere]">
                <Icon size={16} aria-hidden className="mt-px shrink-0 text-[var(--moss)]" />
                <span className="min-w-0">{highlight.text}</span>
              </li>
            );
          })}
        </ul>
      )}

      {sourceLink && (
        <div className="mt-3">
          <OutLink href={sourceLink.href}><span className="min-w-0 [overflow-wrap:anywhere]">Read more on {sourceLink.hostname.replace(/^www\./i, '')}</span></OutLink>
        </div>
      )}
      {info.lastChecked && (
        <p className="mt-2 border-t border-[var(--line)] pt-3 text-[12px] text-[var(--ink-2)]">
          Source checked {fmtDate(info.lastChecked)}.
        </p>
      )}
    </section>
  );
}
