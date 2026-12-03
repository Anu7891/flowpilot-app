/** Pure rules for moving a card around the kanban board with the keyboard. */
export type MoveKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

export type KeyboardMove<S> = {
  status: S;
  /** Card to insert in front of; null means "end of the column". */
  beforeId: string | null;
  /** Where the card lands (1-based) and how many cards that column will hold. */
  place: number;
  total: number;
};

export const isMoveKey = (key: string): key is MoveKey =>
  key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight';

/**
 * `columns` are in on-screen order, each with its card ids top to bottom.
 * Returns null when the card is already at that edge (or isn't on the board).
 */
export function keyboardMove<S>(
  columns: ReadonlyArray<{ status: S; ids: readonly string[] }>,
  id: string,
  key: MoveKey,
): KeyboardMove<S> | null {
  const c = columns.findIndex((col) => col.ids.includes(id));
  if (c === -1) return null;
  const { status, ids } = columns[c];
  const i = ids.indexOf(id);

  if (key === 'ArrowUp') {
    return i === 0 ? null : { status, beforeId: ids[i - 1], place: i, total: ids.length };
  }
  if (key === 'ArrowDown') {
    return i === ids.length - 1 ? null : { status, beforeId: ids[i + 2] ?? null, place: i + 2, total: ids.length };
  }
  const target = columns[c + (key === 'ArrowLeft' ? -1 : 1)];
  if (!target) return null;
  const at = Math.min(i, target.ids.length); // keep roughly the same height
  return { status: target.status, beforeId: target.ids[at] ?? null, place: at + 1, total: target.ids.length + 1 };
}
