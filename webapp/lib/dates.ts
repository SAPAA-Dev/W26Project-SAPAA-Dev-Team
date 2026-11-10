const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const EDMONTON_TIME_ZONE = 'America/Edmonton';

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
