const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const EDMONTON_TIME_ZONE = 'America/Edmonton';
// Keep the local boundary in sync with the work party migration. Older time zone data may omit this change.
const ALBERTA_TIME_FIRST_DAY = '2026-11-01';
const ALBERTA_TIME_OFFSET = '-06:00';
const ALBERTA_TIME_START = Date.parse(`${ALBERTA_TIME_FIRST_DAY}T00:00:00${ALBERTA_TIME_OFFSET}`);

const edmontonCalendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: EDMONTON_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function edmontonToday(now = new Date()): string {
  const { year, month, day } = Object.fromEntries(
    edmontonCalendar.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  return `${year}-${month}-${day}`;
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_ONLY.test(value) || value.startsWith('0000-')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const edmontonMinute = new Intl.DateTimeFormat('en-CA', {
  timeZone: EDMONTON_TIME_ZONE,
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function edmontonLocalMinute(timestamp: number): string {
  const { year, month, day, hour, minute } = Object.fromEntries(
    edmontonMinute.formatToParts(timestamp).map(({ type, value }) => [type, value]),
  );
  return `${year.padStart(4, '0')}-${month}-${day}T${hour}:${minute}`;
}

export function edmontonMinuteToIso(value: unknown): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
      || !isIsoDate(value.slice(0, 10))) return null;
  if (value.slice(0, 10) >= ALBERTA_TIME_FIRST_DAY) return new Date(`${value}${ALBERTA_TIME_OFFSET}`).toISOString();
  const wallTime = Date.parse(`${value}Z`);
  const day = 86_400_000;
  // Use both offsets around a clock change. A skipped or repeated minute has no single instant.
  const offsets = new Set([wallTime - day, wallTime + day].map(
    (sample) => Date.parse(`${edmontonLocalMinute(sample)}Z`) - sample,
  ));
  const candidates = [...offsets].map((offset) => wallTime - offset)
    .filter((timestamp) => Number.isFinite(timestamp) && edmontonLocalMinute(timestamp) === value);
  return candidates.length === 1 ? new Date(candidates[0]).toISOString() : null;
}

export function edmontonTimeZoneAt(value: string): string {
  return Date.parse(value) >= ALBERTA_TIME_START ? 'Etc/GMT+6' : EDMONTON_TIME_ZONE;
}

type DisplayDateOptions = {
  missingLabel?: string;
  includeTime?: boolean;
  timeZone?: string;
};

export function formatDate(
  value: string | null | undefined,
  style: 'medium' | 'long' = 'medium',
  { missingLabel = 'No date', includeTime = false, timeZone = EDMONTON_TIME_ZONE }: DisplayDateOptions = {},
): string {
  if (!value) return missingLabel;
  const dateOnly = DATE_ONLY.test(value);
  if (dateOnly && !isIsoDate(value)) return missingLabel;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return missingLabel;

  return new Intl.DateTimeFormat('en-CA', {
    dateStyle: style,
    // A stored calendar day should display the same date in every time zone.
    timeZone: dateOnly ? 'UTC' : timeZone,
    timeStyle: includeTime && !dateOnly ? 'short' : undefined,
  }).format(date);
}
