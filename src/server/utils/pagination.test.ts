import { describe, expect, it } from 'vitest';
import { afterCursor, afterPositionCursor, decodeCursor, decodePositionCursor, encodeCursor, encodePositionCursor, page } from './pagination';

const row = (id: string, iso: string) => ({ id, createdAt: new Date(iso) });

describe('cursor encode/decode', () => {
  it('round-trips a row into the same cursor', () => {
    const r = row('task_123', '2026-01-02T03:04:05.000Z');
    expect(decodeCursor(encodeCursor(r))).toEqual({ id: 'task_123', createdAt: '2026-01-02T03:04:05.000Z' });
  });

  it('produces URL-safe output (base64url, no + / =)', () => {
    const c = encodeCursor(row('x'.repeat(40), '2026-12-31T23:59:59.999Z'));
    expect(c).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it.each([null, undefined, ''])('returns null for empty input (%s)', (raw) => {
    expect(decodeCursor(raw)).toBeNull();
  });

  it('returns null for garbage instead of throwing', () => {
    expect(decodeCursor('not-a-cursor')).toBeNull();
  });

  it('returns null when the JSON has the wrong shape', () => {
    const bad = Buffer.from(JSON.stringify({ createdAt: 1, id: 2 })).toString('base64url');
    expect(decodeCursor(bad)).toBeNull();
  });
});

describe('afterCursor', () => {
  it('is an empty filter when there is no cursor', () => {
    expect(afterCursor(null)).toEqual({});
  });

  it('selects rows strictly older, tie-breaking on id', () => {
    const at = '2026-05-01T00:00:00.000Z';
    expect(afterCursor({ createdAt: at, id: 'm' })).toEqual({
      OR: [{ createdAt: { lt: new Date(at) } }, { createdAt: new Date(at), id: { lt: 'm' } }],
    });
  });
});

describe('page', () => {
  const rows = [
    row('c', '2026-01-03T00:00:00.000Z'),
    row('b', '2026-01-02T00:00:00.000Z'),
    row('a', '2026-01-01T00:00:00.000Z'),
  ];

  it('returns all rows and no next cursor when there is no extra row', () => {
    expect(page(rows, 3)).toEqual({ items: rows, nextCursor: null });
  });

  it('slices to the limit and points the cursor at the last returned row', () => {
    const { items, nextCursor } = page(rows, 2);
    expect(items.map((r) => r.id)).toEqual(['c', 'b']);
    expect(decodeCursor(nextCursor)).toEqual({ id: 'b', createdAt: '2026-01-02T00:00:00.000Z' });
  });

  it('handles an empty result', () => {
    expect(page([], 10)).toEqual({ items: [], nextCursor: null });
  });
});

describe('position cursor', () => {
  it('round-trips position and id', () => {
    expect(decodePositionCursor(encodePositionCursor({ position: 1536.5, id: 't1' }))).toEqual({ position: '1536.5', id: 't1' });
  });

  it.each(['2048', 'not-base64!', Buffer.from('{"position":"abc","id":"t"}').toString('base64url')])(
    'ignores a malformed cursor (%s) instead of crashing the query', (raw) => {
      expect(decodePositionCursor(raw)).toBeNull();
    });

  it('adds no filter on the first page', () => {
    expect(afterPositionCursor(null)).toEqual({});
  });
});

describe('decodeCursor with a bad date', () => {
  it('is ignored instead of reaching the database as Invalid Date', () => {
    const raw = Buffer.from(JSON.stringify({ createdAt: 'yesterday-ish', id: 'x' })).toString('base64url');
    expect(decodeCursor(raw)).toBeNull();
  });
});
