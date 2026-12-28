import { describe, expect, test } from 'vitest';
import { addUp, COLUMNS, HIT, kept, MISS, ROWS, took } from '../src/model/cache';
import { END, length, saving } from '../src/model/save';
import { NOTES, SLICES, turns } from '../src/model/turns';

describe('adding up a grid', () => {
  const lines = (ROWS * COLUMNS) / 8, all = ROWS * COLUMNS;
  test('along the rows, every line is fetched once', () => {
    for (const room of [2, 4, 8, 16]) expect(took(addUp('rows', room))).toBe(lines * MISS + (all - lines) * HIT);
  });
  test('down the columns, a small cache has always just thrown out what comes next', () => {
    expect(addUp('columns', 4).every((r) => !r.hit)).toBe(true);
    expect(took(addUp('columns', 8))).toBe(took(addUp('rows', 8)));
  });
  test('both orders read every number once, and a hit is always in the cache', () => {
    for (const order of ['rows', 'columns'] as const) for (const room of [3, 4, 8]) {
      const reads = addUp(order, room);
      expect(new Set(reads.map((r) => r.n)).size).toBe(all);
      reads.forEach((r, i) => expect(kept(reads, i).includes(Math.floor(r.n / 8))).toBe(r.hit));
      expect(Math.max(...reads.map((r) => r.slot))).toBeLessThan(room);
    }
  });
});

describe('saving a file and pulling the plug', () => {
  test('whenever the plug comes out, the file is the old version or the new one', () => {
    for (const wait of [false, true]) for (let pulled = 0; pulled < END; pulled += 0.05) {
      const end = saving({ wait, pulled }, length({ wait, pulled }));
      expect(end).toMatchObject({ power: true, system: 0, read: 1 });
      // The map only ever leads to a page that is complete.
      if (end.file === 'new') expect(end.page).toBe(1);
      // A program that waited never promises too much.
      if (wait && end.told) expect(end.file).toBe('new');
    }
  });
  test('a program that does not wait can say “saved” and still lose it', () => {
    expect(saving({ wait: false, pulled: 5 }, 9)).toMatchObject({ told: true, file: 'old' });
    expect(saving({ wait: true, pulled: 6 }, 10)).toMatchObject({ told: true, file: 'new' });
    expect(saving({ wait: false }, END)).toMatchObject({ told: true, file: 'new', system: 1 });
  });
});

describe('taking turns', () => {
  test('every busy program gets the same share, whatever the numbers', () => {
    for (const count of [1, 2, 4, 8]) for (let busy = 1; busy < 20; busy++) {
      const { cores } = turns(busy, count), runs = cores.flat().filter(Boolean) as string[];
      expect(runs.length).toBe(Math.min(busy, count) * SLICES);
      const each = [...new Set(runs)].map((name) => runs.filter((x) => x === name).length);
      expect(each.length).toBe(Math.min(busy, count * SLICES));
      expect(Math.max(...each) - Math.min(...each)).toBeLessThanOrEqual(1);
      // No program is ever on two cores at once.
      for (let s = 0; s < SLICES; s++) {
        const now = cores.map((c) => c[s]).filter(Boolean);
        expect(new Set(now).size).toBe(now.length);
      }
    }
  });
  test('a key press is answered in the very next slice, however busy the computer is', () => {
    for (const count of [1, 2, 4, 8]) expect(turns(19, count, [5, 11])).toMatchObject({ answered: [6, 12] });
    expect(turns(19, 1, [5]).cores[0].filter((x) => x === NOTES)).toHaveLength(1);
  });
});
