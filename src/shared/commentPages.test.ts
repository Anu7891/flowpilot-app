import { describe, expect, it } from 'vitest';
import { addNewest, oldestFirst, removeById, replaceById, type Paged } from './commentPages';

type C = { id: string; message?: string };
const data = (): Paged<C> => ({
  pages: [
    { items: [{ id: '4' }, { id: '3' }], nextCursor: 'c' },
    { items: [{ id: '2' }, { id: '1' }], nextCursor: null },
  ],
  pageParams: [null, 'c'],
});
const ids = (d: Paged<C>) => oldestFirst(d).map((c) => c.id);

describe('comment pages', () => {
  it('flattens newest-first pages into oldest-first order', () => {
    expect(ids(data())).toEqual(['1', '2', '3', '4']);
  });

  it('adds a new comment at the end without touching cursors', () => {
    const next = addNewest(data(), { id: '5' });
    expect(ids(next)).toEqual(['1', '2', '3', '4', '5']);
    expect(next.pages.map((p) => p.nextCursor)).toEqual(['c', null]);
  });

  it('edits and removes a comment on any page', () => {
    expect(oldestFirst(replaceById(data(), { id: '1', message: 'new' }))[0].message).toBe('new');
    expect(ids(removeById(data(), '2'))).toEqual(['1', '3', '4']);
  });

  it('shows a comment once if two pages both contain it', () => {
    const d = data();
    d.pages[1].items.unshift({ id: '3' });
    expect(ids(d)).toEqual(['1', '2', '3', '4']);
  });
});
