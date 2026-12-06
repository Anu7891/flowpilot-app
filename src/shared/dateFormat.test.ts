import { describe, expect, it } from 'vitest';
import { formatDayKey, formatDueDate, formatMoment, toDateFormat } from './dateFormat';

describe('formatDayKey', () => {
  it('renders every supported format', () => {
    expect(formatDayKey('2026-12-05')).toBe('05 Dec 2026');
    expect(formatDayKey('2026-12-05', 'MM/DD/YYYY')).toBe('12/05/2026');
    expect(formatDayKey('2026-12-05', 'DD/MM/YYYY')).toBe('05/12/2026');
    expect(formatDayKey('2026-12-05', 'YYYY-MM-DD')).toBe('2026-12-05');
  });
  it('supports short labels without the year', () => {
    expect(formatDayKey('2026-12-05', 'DD MMM YYYY', false)).toBe('05 Dec');
    expect(formatDayKey('2026-12-05', 'MM/DD/YYYY', false)).toBe('12/05');
  });
  it('returns malformed input unchanged', () => expect(formatDayKey('nope')).toBe('nope'));
});

describe('formatDueDate', () => {
  it('never shifts the calendar day', () => expect(formatDueDate('2026-12-05T00:00:00.000Z', 'DD/MM/YYYY')).toBe('05/12/2026'));
});

describe('formatMoment', () => {
  it('shows the moment in the workspace timezone', () => {
    const iso = '2026-12-05T22:00:00.000Z';
    expect(formatMoment(iso, 'UTC')).toBe('05 Dec 2026 22:00');
    expect(formatMoment(iso, 'Asia/Kolkata', 'YYYY-MM-DD')).toBe('2026-12-06 03:30');
  });
  it('falls back to UTC for a bad zone or empty for a bad date', () => {
    expect(formatMoment('2026-12-05T10:00:00.000Z', 'Mars/Base')).toBe('05 Dec 2026 10:00');
    expect(formatMoment('garbage')).toBe('');
  });
});

describe('toDateFormat', () => {
  it('falls back to the default for unknown values', () => expect(toDateFormat('x')).toBe('DD MMM YYYY'));
});
