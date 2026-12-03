import { describe, expect, it } from 'vitest';
import { isMoveKey, keyboardMove } from './board';

const columns = [
  { status: 'TODO', ids: ['a', 'b', 'c'] },
  { status: 'DOING', ids: ['d'] },
  { status: 'DONE', ids: [] },
];

describe('keyboardMove', () => {
  it('moves up in front of the previous card', () => {
    expect(keyboardMove(columns, 'b', 'ArrowUp')).toEqual({ status: 'TODO', beforeId: 'a', place: 1, total: 3 });
  });

  it('moves down in front of the card two places below, or to the end', () => {
    expect(keyboardMove(columns, 'a', 'ArrowDown')).toEqual({ status: 'TODO', beforeId: 'c', place: 2, total: 3 });
    expect(keyboardMove(columns, 'b', 'ArrowDown')).toEqual({ status: 'TODO', beforeId: null, place: 3, total: 3 });
  });

  it('moves sideways keeping the height, clamped to a shorter column', () => {
    expect(keyboardMove(columns, 'a', 'ArrowRight')).toEqual({ status: 'DOING', beforeId: 'd', place: 1, total: 2 });
    expect(keyboardMove(columns, 'c', 'ArrowRight')).toEqual({ status: 'DOING', beforeId: null, place: 2, total: 2 });
    expect(keyboardMove(columns, 'd', 'ArrowRight')).toEqual({ status: 'DONE', beforeId: null, place: 1, total: 1 });
    expect(keyboardMove(columns, 'd', 'ArrowLeft')).toEqual({ status: 'TODO', beforeId: 'a', place: 1, total: 4 });
  });

  it('does nothing at the edges or for an unknown card', () => {
    expect(keyboardMove(columns, 'a', 'ArrowUp')).toBeNull();
    expect(keyboardMove(columns, 'c', 'ArrowDown')).toBeNull();
    expect(keyboardMove(columns, 'a', 'ArrowLeft')).toBeNull();
    expect(keyboardMove(columns, 'zz', 'ArrowRight')).toBeNull();
  });

  it('recognises only arrow keys', () => {
    expect(isMoveKey('ArrowLeft')).toBe(true);
    expect(isMoveKey('Enter')).toBe(false);
  });
});
