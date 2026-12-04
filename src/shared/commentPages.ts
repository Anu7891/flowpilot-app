/**
 * Pure helpers for the paged comment cache. The API returns newest-first pages: pages[0] holds the
 * latest comments and each following page is older. The panel shows them oldest-first.
 */
export type Page<T> = { items: T[]; nextCursor: string | null };
export type Paged<T> = { pages: Page<T>[]; pageParams: unknown[] };

export function oldestFirst<T extends { id: string }>(data: Paged<T>): T[] {
  const byId = new Map<string, T>();
  for (const p of data.pages) for (const item of p.items) byId.set(item.id, item);
  return [...byId.values()].reverse();
}

const mapPages = <T>(data: Paged<T>, fn: (items: T[], index: number) => T[]): Paged<T> => ({
  ...data,
  pages: data.pages.map((p, i) => ({ ...p, items: fn(p.items, i) })),
});

export const addNewest = <T>(data: Paged<T>, item: T) =>
  mapPages(data, (items, i) => (i === 0 ? [item, ...items] : items));

export const replaceById = <T extends { id: string }>(data: Paged<T>, item: T) =>
  mapPages(data, (items) => items.map((x) => (x.id === item.id ? item : x)));

export const removeById = <T extends { id: string }>(data: Paged<T>, id: string) =>
  mapPages(data, (items) => items.filter((x) => x.id !== id));
