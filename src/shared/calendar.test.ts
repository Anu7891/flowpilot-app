import { describe, expect, it } from 'vitest';
import { addMonths, dueKey, groupByDueDay, isOverdue, keyToIso, monthGrid, todayKey } from './calendar';

describe('monthGrid', () => {
  it('starts on Monday and fills whole weeks', () => {
    const cells = monthGrid({ year: 2026, month: 11 }); // Dec 2026 starts on a Tuesday
    expect(cells).toHaveLength(35);
    expect(cells[0]).toEqual({ key: '2026-11-30', day: 30, inMonth: false });
    expect(cells[1]).toEqual({ key: '2026-12-01', day: 1, inMonth: true });
    expect(cells.at(-1)?.key).toBe('2027-01-03');
  });

  it('needs only four weeks for a February that starts on Monday', () => {
    expect(monthGrid({ year: 2027, month: 1 })).toHaveLength(28);
  });

  it('needs six weeks when a long month starts late in the week', () => {
    expect(monthGrid({ year: 2026, month: 7 })).toHaveLength(42); // Aug 2026 starts on Saturday
  });

  it('includes 29 February in a leap year', () => {
    expect(monthGrid({ year: 2028, month: 1 }).some((c) => c.key === '2028-02-29' && c.inMonth)).toBe(true);
  });
});

describe('addMonths', () => {
  it('rolls over the year in both directions', () => {
    expect(addMonths({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(addMonths({ year: 2027, month: 0 }, -1)).toEqual({ year: 2026, month: 11 });
  });
});

describe('due days', () => {
  it('round-trips a day key through the stored ISO format', () => {
    expect(dueKey(keyToIso('2026-12-03'))).toBe('2026-12-03');
  });

  it('formats today from local date parts', () => {
    expect(todayKey(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  it('is overdue only after the due day, and never for closed tasks', () => {
    const due = keyToIso('2026-12-03');
    expect(isOverdue({ dueDate: due, status: 'TODO' }, '2026-12-03')).toBe(false);
    expect(isOverdue({ dueDate: due, status: 'TODO' }, '2026-12-04')).toBe(true);
    expect(isOverdue({ dueDate: due, status: 'DONE' }, '2026-12-04')).toBe(false);
    expect(isOverdue({ dueDate: due, status: 'CANCELED' }, '2026-12-04')).toBe(false);
    expect(isOverdue({ dueDate: null, status: 'TODO' }, '2026-12-04')).toBe(false);
  });

  it('groups tasks by day and keeps undated ones apart', () => {
    const { byDay, unscheduled } = groupByDueDay([
      { id: 'a', dueDate: keyToIso('2026-12-03') },
      { id: 'b', dueDate: null },
      { id: 'c', dueDate: keyToIso('2026-12-03') },
    ]);
    expect(byDay.get('2026-12-03')?.map((t) => t.id)).toEqual(['a', 'c']);
    expect(unscheduled.map((t) => t.id)).toEqual(['b']);
  });
});
