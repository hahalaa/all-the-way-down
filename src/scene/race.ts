/** Two programs add up the same grid of numbers. One goes along the rows, the other down the columns, and each has its own small cache. */
import { diagram, type Diagram } from './diagram';
import { QUIET, T, write } from './software';
import { MONO } from './kit';
import type { Site } from './more';
import { addUp, COLUMNS, kept, MISS, PER_LINE, ROWS, type Order, type Read } from '../model/cache';

const ORDERS: { order: Order; title: string; code: string }[] = [
  { order: 'rows', title: 'Along the rows', code: 'sum += grid[row][i]' },
  { order: 'columns', title: 'Down the columns', code: 'sum += grid[i][column]' },
];
const ROW = T * 1.12, GRID = COLUMNS * T, GAP = 0.08, CACHE = PER_LINE * T, W = GRID + GAP + CACHE, HEAD = 0.21, HALF = HEAD + ROWS * ROW + 0.05;
/** The most lines the visitor can give the cache. */
const MOST = 8;
/** Seconds of the scene for one nanosecond. */
const PACE = 0.00118;
const DIGITS = 4, EACH = ROWS * COLUMNS + MOST * PER_LINE + DIGITS;

export type Race = Diagram & { set(room: number): void };

export function buildRace(site: Site): Race {
  let room = 4, runs: Read[][] = [];
  const count = () => {
    runs = ORDERS.map(({ order }) => addUp(order, room));
  };
  count();
  const top = (half: number) => HALF - 0.03 - half * HALF, left = -W / 2;
  return Object.assign(diagram(site, {
    id: 'cache', w: W + 0.12, h: HALF * 2 + 0.08, tiles: EACH * 2,
    span: () => ROWS * COLUMNS * MISS * PACE + 0.8,
    cards: (card) => ORDERS.forEach(({ title, code }, half) => {
      const y = top(half) - 0.055;
      card(left + GRID / 2, y, GRID, 0.1, (c) => {
        write(c, title, 0.025, 0.068, 0.062);
        write(c, code, GRID - 0.025, 0.064, 0.033, QUIET, MONO, 'right');
      });
      for (const [x, w, text] of [[left + GRID / 2, GRID, 'Main memory'], [left + W - CACHE / 2, CACHE, 'Its cache']] as [number, number, string][]) card(x, y - 0.0925, w, 0.062, (c) => write(c, text, 0.025, 0.045, 0.046, QUIET));
      card(left + W - 0.1, y, 0.2, 0.1, (c) => write(c, 'ns', 0.03, 0.067, 0.062, QUIET));
    }),
    tell(tiles, t) {
      const ns = t / PACE;
      runs.forEach((reads, half) => {
        const from = half * EACH, y0 = top(half) - HEAD - ROW / 2, done = reads.findIndex((r) => r.to > ns), at = done < 0 ? reads.length : done, now = reads[at];
        const slots = kept(reads, at), coming = now && !now.hit ? Math.floor(now.n / PER_LINE) : -1, along = now ? (ns - now.from) / (now.to - now.from) : 0;
        const read = new Set(reads.slice(0, at).map((r) => r.n)), glyph = (n: number) => 49 + ((n * 7 + (n >> 3) * 5) % 9);
        for (let n = 0; n < ROWS * COLUMNS; n++) {
          const line = Math.floor(n / PER_LINE), own = n === now?.n;
          tiles.set(from + n, {
            at: [left + ((n % COLUMNS) + 0.5) * T, y0 - Math.floor(n / COLUMNS) * ROW, own ? 0.02 : 0], glyph: glyph(n),
            mute: !own, lit: own ? 1 : line === coming ? 0.75 : slots.includes(line) ? 0.4 : 0, letter: own ? 1 : 0, fade: read.has(n) && !own ? 0.75 : 0,
          });
        }
        for (let s = 0; s < MOST; s++) for (let k = 0; k < PER_LINE; k++) {
          const arriving = s === now?.slot && coming >= 0, line = arriving ? coming : slots[s], n = line * PER_LINE + k, own = !arriving && n === now?.n;
          tiles.set(from + ROWS * COLUMNS + s * PER_LINE + k, {
            at: [left + GRID + GAP + (k + 0.5) * T, y0 - s * ROW, 0], glyph: line === undefined ? 0 : glyph(n), fade: line === undefined ? 0.6 : 0,
            mute: true, lit: own ? 1 : line === undefined ? 0 : 0.4, letter: own ? 1 : 0, size: s < room ? (arriving ? 0.35 + 0.65 * along : 1) : 0,
          });
        }
        const text = String(Math.round(Math.min(ns, reads.at(-1)!.to))).padStart(DIGITS);
        for (let i = 0; i < DIGITS; i++) tiles.set(from + EACH - DIGITS + i, { at: [left + GRID + GAP + (i + 0.5) * T, top(half) - 0.055, 0], glyph: text.charCodeAt(i) - 32 ? text.charCodeAt(i) : 0, lit: at === reads.length ? 0.8 : 0, mute: true });
      });
    },
  }), {
    set(v: number) {
      room = v;
      count();
    },
  });
}
