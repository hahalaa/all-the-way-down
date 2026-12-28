/** Adding up a grid of numbers in two orders, with a small cache between the processor and main memory. */

export const ROWS = 8, COLUMNS = 16;
/** Numbers of eight bytes in one line of 64 bytes, which is what memory hands over at a time. */
export const PER_LINE = 8;
/** Nanoseconds to read a number that is in the cache, and one that is not. */
export const HIT = 1, MISS = 70;

export type Order = 'rows' | 'columns';
/** One number read: which one, whether it was in the cache, and which place in the cache its line has. Times in nanoseconds. */
export type Read = { n: number; hit: boolean; slot: number; from: number; to: number };

/** The cache has room for `room` lines. When it is full, the line that was used longest ago makes way. */
export function addUp(order: Order, room: number): Read[] {
  const slots: number[] = [], used: number[] = [], reads: Read[] = [];
  let now = 0;
  for (let i = 0; i < ROWS * COLUMNS; i++) {
    const n = order === 'rows' ? i : (i % ROWS) * COLUMNS + Math.floor(i / ROWS), line = Math.floor(n / PER_LINE);
    let slot = slots.indexOf(line);
    const hit = slot >= 0;
    if (!hit) {
      slot = slots.length < room ? slots.length : used.indexOf(Math.min(...used));
      slots[slot] = line;
    }
    used[slot] = i;
    reads.push({ n, hit, slot, from: now, to: (now += hit ? HIT : MISS) });
  }
  return reads;
}
/** The line in each place of the cache once every read before `count` is done. */
export function kept(reads: Read[], count: number): number[] {
  const slots: number[] = [];
  for (const r of reads.slice(0, count)) slots[r.slot] = Math.floor(r.n / PER_LINE);
  return slots;
}
export const took = (reads: Read[]): number => reads.at(-1)!.to;
