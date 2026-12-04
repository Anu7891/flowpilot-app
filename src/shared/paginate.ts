/**
 * Follows `nextCursor` until the list is exhausted. Items are de-duplicated by id because a row
 * moved while we are paging can legitimately show up twice. `maxPages` stops a runaway loop.
 */
export async function collectPages<T extends { id: string }>(
  fetchPage: (cursor: string | null) => Promise<{ items: T[]; nextCursor: string | null }>,
  maxPages = 25,
): Promise<T[]> {
  const byId = new Map<string, T>();
  let cursor: string | null = null;
  for (let i = 0; i < maxPages; i++) {
    const res: { items: T[]; nextCursor: string | null } = await fetchPage(cursor);
    for (const item of res.items) byId.set(item.id, item);
    cursor = res.nextCursor;
    if (!cursor) break;
  }
  return [...byId.values()];
}
