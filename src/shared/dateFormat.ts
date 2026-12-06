/**
 * Workspace date display preferences (the `dateFormat` + `timezone` settings).
 *
 * Two kinds of values, handled differently on purpose:
 *  - a due date is a calendar DAY (stored as UTC midnight) -> never shift timezone
 *  - createdAt-style values are MOMENTS -> shown in the workspace timezone
 */

export const DATE_FORMATS = ['DD MMM YYYY', 'MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'] as const;
export type DateFormat = (typeof DATE_FORMATS)[number];
export const DEFAULT_DATE_FORMAT: DateFormat = 'DD MMM YYYY';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const toDateFormat = (v: unknown): DateFormat =>
  (DATE_FORMATS as readonly string[]).includes(v as string) ? (v as DateFormat) : DEFAULT_DATE_FORMAT;

/** Format a "YYYY-MM-DD" key. `withYear: false` gives a short label like "05 Dec" / "12/05". */
export function formatDayKey(key: string, format: DateFormat = DEFAULT_DATE_FORMAT, withYear = true): string {
  const [y, m, d] = key.split('-');
  if (!y || !m || !d) return key;
  const mon = MONTHS[Number(m) - 1] ?? m;
  switch (format) {
    case 'MM/DD/YYYY': return withYear ? `${m}/${d}/${y}` : `${m}/${d}`;
    case 'DD/MM/YYYY': return withYear ? `${d}/${m}/${y}` : `${d}/${m}`;
    case 'YYYY-MM-DD': return withYear ? `${y}-${m}-${d}` : `${m}-${d}`;
    default: return withYear ? `${d} ${mon} ${y}` : `${d} ${mon}`;
  }
}

/** Format a stored calendar day (ISO string at UTC midnight). */
export const formatDueDate = (iso: string, format?: DateFormat, withYear = true) =>
  formatDayKey(iso.slice(0, 10), format, withYear);

function validZone(tz: string): string {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return tz; } catch { return 'UTC'; }
}

/** A moment, as "<date> <HH:mm>" in the workspace timezone. */
export function formatMoment(iso: string, timezone = 'UTC', format?: DateFormat): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: validZone(timezone), year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const p = (t: string) => parts.find((x) => x.type === t)?.value ?? '';
  return `${formatDayKey(`${p('year')}-${p('month')}-${p('day')}`, format)} ${p('hour')}:${p('minute')}`;
}
