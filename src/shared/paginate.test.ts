import { describe, expect, it, vi } from 'vitest';
import { collectPages } from './paginate';

describe('collectPages', () => {
  it('follows cursors and passes each one back', async () => {
    const fetchPage = vi.fn()
      .mockResolvedValueOnce({ items: [{ id: 'a' }], nextCursor: 'c1' })
      .mockResolvedValueOnce({ items: [{ id: 'b' }], nextCursor: null });
    expect(await collectPages(fetchPage)).toEqual([{ id: 'a' }, { id: 'b' }]);
    expect(fetchPage.mock.calls).toEqual([[null], ['c1']]);
  });

  it('keeps one copy of a row seen on two pages (latest wins)', async () => {
    const fetchPage = vi.fn()
      .mockResolvedValueOnce({ items: [{ id: 'a', v: 1 }], nextCursor: 'c1' })
      .mockResolvedValueOnce({ items: [{ id: 'a', v: 2 }], nextCursor: null });
    expect(await collectPages(fetchPage)).toEqual([{ id: 'a', v: 2 }]);
  });

  it('stops at maxPages if the cursor never ends', async () => {
    const fetchPage = vi.fn().mockResolvedValue({ items: [], nextCursor: 'again' });
    await collectPages(fetchPage, 3);
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });
});
