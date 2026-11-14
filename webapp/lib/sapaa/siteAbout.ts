import { isIsoDate } from '@/lib/dates';

export const HIGHLIGHT_KINDS = ['area', 'habitat', 'wildlife', 'access', 'history'] as const;
export type HighlightKind = (typeof HIGHLIGHT_KINDS)[number];

export interface SiteAbout {
  summary: string;
  highlights: { kind: HighlightKind; text: string }[];
  sourceName: string;
  sourceUrl: string;
  lastChecked: string;
}

export const SITE_ABOUT_LIMITS = {
  summary: 10_000,
  highlights: 30,
  highlightText: 500,
  sourceName: 150,
  sourceUrl: 2048,
};

function field(value: unknown, label: string, maximum: number): string {
  if (typeof value !== 'string' || value.length > maximum || value.includes('\0')) {
    throw new Error(`${label} must be text of at most ${maximum} characters.`);
  }
  return value.trim();
}

export function siteAboutSourceUrl(value: string): URL | null {
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  return (url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password ? url : null;
}

export function validateSiteAbout(value: unknown): SiteAbout {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('About this area is not valid.');
  }
  const about = value as Record<string, unknown>;
  const summary = field(about.summary, 'Description', SITE_ABOUT_LIMITS.summary);
  const sourceName = field(about.sourceName, 'Source name', SITE_ABOUT_LIMITS.sourceName);
  const sourceUrl = field(about.sourceUrl, 'Source link', SITE_ABOUT_LIMITS.sourceUrl);
  if (sourceUrl && !siteAboutSourceUrl(sourceUrl)) {
    throw new Error('Enter a source link that starts with http:// or https://.');
  }
  const lastChecked = about.lastChecked;
  if (lastChecked !== '' && !isIsoDate(lastChecked)) throw new Error('Enter a valid source check date.');
  if (!Array.isArray(about.highlights) || about.highlights.length > SITE_ABOUT_LIMITS.highlights) {
    throw new Error(`Enter at most ${SITE_ABOUT_LIMITS.highlights} highlights.`);
  }
  const highlights = about.highlights.map((highlight: unknown) => {
    if (!highlight || typeof highlight !== 'object' || !('kind' in highlight) ||
      !('text' in highlight) || !HIGHLIGHT_KINDS.includes(highlight.kind as HighlightKind)) {
      throw new Error('Choose a valid highlight type.');
    }
    return {
      kind: highlight.kind as HighlightKind,
      text: field(highlight.text, 'Highlight', SITE_ABOUT_LIMITS.highlightText),
    };
  }).filter((highlight) => highlight.text);
  return { summary, highlights, sourceName, sourceUrl, lastChecked };
}
