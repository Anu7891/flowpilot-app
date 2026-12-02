import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { allowRequest } from './ratelimit';

// The limiter keeps state in a module-level Map, so every test uses its own key.
let n = 0;
const freshKey = () => `test-key-${++n}`;

describe('allowRequest (fixed window)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('allows up to `limit` requests, then blocks', () => {
    const key = freshKey();
    expect([1, 2, 3].map(() => allowRequest(key, 3, 60_000))).toEqual([true, true, true]);
    expect(allowRequest(key, 3, 60_000)).toBe(false);
  });

  it('keeps separate counters per key', () => {
    const a = freshKey();
    const b = freshKey();
    expect(allowRequest(a, 1, 60_000)).toBe(true);
    expect(allowRequest(a, 1, 60_000)).toBe(false);
    expect(allowRequest(b, 1, 60_000)).toBe(true);
  });

  it('opens a new window once the old one has expired', () => {
    const key = freshKey();
    allowRequest(key, 1, 1_000);
    expect(allowRequest(key, 1, 1_000)).toBe(false);
    vi.advanceTimersByTime(1_001);
    expect(allowRequest(key, 1, 1_000)).toBe(true);
  });

  it('still blocks right up to the end of the window', () => {
    const key = freshKey();
    allowRequest(key, 1, 1_000);
    vi.advanceTimersByTime(999);
    expect(allowRequest(key, 1, 1_000)).toBe(false);
  });
});
