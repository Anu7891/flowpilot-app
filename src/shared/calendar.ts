/**
 * Pure date helpers for the calendar view.
 *
 * A due date is a calendar day, not a moment: the date input saves it as UTC
 * midnight. So everything here works on "YYYY-MM-DD" keys and does arithmetic
 * in UTC. Converting to local time would show the previous day west of UTC.
 */

export type Month = { year: number; month: number }; // month: 0-11
export type DayCell = { key: string; day: number; inMonth: boolean };

const DAY_MS = 86_400_000;

/** The calendar day of a stored due date. */
export const dueKey = (iso: string) => iso.slice(0, 10);

/** The calendar day it currently is for the viewer (local time on purpose). */
export function todayKey(now: Date = new Date()): string {
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${mm}-${dd}`;
}

export const keyToIso = (key: string) => `${key}T00:00:00.000Z`;

export function addMonths({ year, month }: Month, delta: number): Month {
  const d = new Date(Date.UTC(year, month + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
}

/** Whole weeks (Monday first) covering the month, padded with neighbouring days. */
export function monthGrid({ year, month }: Month): DayCell[] {
  const first = Date.UTC(year, month, 1);
  const lead = (new Date(first).getUTCDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const total = Math.ceil((lead + daysInMonth) / 7) * 7;
  return Array.from({ length: total }, (_, i) => {
    const d = new Date(first + (i - lead) * DAY_MS);
    return { key: d.toISOString().slice(0, 10), day: d.getUTCDate(), inMonth: d.getUTCMonth() === month };
  });
}

/** Overdue = the due day is before today and the work isn't finished or dropped. */
export function isOverdue(task: { dueDate: string | null; status: string }, today: string): boolean {
  if (!task.dueDate || task.status === 'DONE' || task.status === 'CANCELED') return false;
  return dueKey(task.dueDate) < today;
}

export function groupByDueDay<T extends { dueDate: string | null }>(tasks: T[]) {
  const byDay = new Map<string, T[]>();
  const unscheduled: T[] = [];
  for (const t of tasks) {
    if (!t.dueDate) { unscheduled.push(t); continue; }
    const key = dueKey(t.dueDate);
    const bucket = byDay.get(key);
    if (bucket) bucket.push(t);
    else byDay.set(key, [t]);
  }
  return { byDay, unscheduled };
}
