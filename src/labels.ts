/** Finds a place for each name in the picture: near its dot, off every other part, and clear of the other names, dots and lines. */
export type Point = { x: number; y: number };
export type Box = Point & { w: number; h: number };
/** `part` is what the name belongs to, as boxes in the window. */
export type Named = { dot: Point; w: number; h: number; part: Box[] };
export type Field = { inside: Box; taken: Box[] };

const FAR = 1e4;
const grow = (b: Box, by: number): Box => ({ x: b.x - by, y: b.y - by, w: b.w + 2 * by, h: b.h + 2 * by });
const has = (b: Box, p: Point) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h;
const shared = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** The name's box, with its middle at `at` from the dot. */
export const boxOf = (n: Named, at: Point): Box => ({ x: n.dot.x + at.x - n.w / 2, y: n.dot.y + at.y - n.h / 2, w: n.w, h: n.h });
/** Where the line leaves the name: the point of the box nearest to the dot. */
export const joint = (b: Box, dot: Point): Point => ({ x: clamp(dot.x, b.x, b.x + b.w), y: clamp(dot.y, b.y, b.y + b.h) });

/** How much of the line from `a` to `b` runs through a box, in pixels. */
export function through(a: Point, b: Point, box: Box): number {
  let from = 0, to = 1;
  for (const [p, d, lo, hi] of [[a.x, b.x - a.x, box.x, box.x + box.w], [a.y, b.y - a.y, box.y, box.y + box.h]]) {
    if (!d && (p <= lo || p >= hi)) return 0;
    if (!d) continue;
    from = Math.max(from, Math.min((lo - p) / d, (hi - p) / d));
    to = Math.min(to, Math.max((lo - p) / d, (hi - p) / d));
  }
  return Math.max(0, to - from) * Math.hypot(b.x - a.x, b.y - a.y);
}
const side = (a: Point, b: Point, c: Point) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
const cross = (a: Point, b: Point, c: Point, d: Point) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);

/** How bad a place is. Anything from `FAR` up is wrong; below that, smaller is closer and clearer. */
export function cost(names: Named[], spots: Point[], i: number, { inside, taken }: Field): number {
  const n = names[i], b = boxOf(n, spots[i]), end = joint(b, n.dot);
  let sum = Math.hypot(end.x - n.dot.x, end.y - n.dot.y);
  if (shared(b, inside) < b.w * b.h - 0.5) sum += 3 * FAR;
  for (const t of taken) sum += shared(b, t) || through(end, n.dot, t) ? FAR + shared(b, t) : 0;
  // Straight above is the calmest place, and a small part should not vanish under its own name.
  sum += (spots[i].y > 0 ? 10 : 0) + (Math.abs(spots[i].x) / n.w) * 8;
  for (const p of n.part) sum += (60 * shared(b, p)) / (p.w * p.h);
  const covers = (part: Box) => (600 * shared(b, part)) / (b.w * b.h) + through(end, n.dot, part) * 0.6;
  names.forEach((o, k) => {
    if (k === i) return;
    const other = boxOf(o, spots[k]), far = joint(other, o.dot);
    if (shared(grow(b, 5), other)) sum += FAR + shared(grow(b, 5), other);
    if (has(grow(b, 9), o.dot)) sum += FAR;
    if (has(grow(other, 9), n.dot)) sum += FAR;
    if (through(end, n.dot, grow({ ...o.dot, w: 0, h: 0 }, 7)) || through(far, o.dot, grow({ ...n.dot, w: 0, h: 0 }, 7))) sum += FAR;
    if (through(end, n.dot, grow(other, 3)) || through(far, o.dot, grow(b, 3)) || cross(end, n.dot, far, o.dot)) sum += FAR;
    sum += Math.max(0, ...o.part.map(covers));
  });
  return sum;
}

const REACH = [15, 20, 27, 36, 47, 60, 76, 95, 120, 150];
/** Every spot to try: 16 directions, near ones first. */
const around = (n: Named): Point[] => REACH.flatMap((r) => Array.from({ length: 16 }, (_, k) => {
  const x = Math.cos((k * Math.PI) / 8), y = Math.sin((k * Math.PI) / 8);
  return { x: x * r + clamp(x * 1.6, -1, 1) * (n.w / 2), y: y * r + clamp(y * 1.6, -1, 1) * (n.h / 2) };
}));

/** Move one name at a time to its best spot until none can do better. */
function settle(names: Named[], field: Field, order: number[]): Point[] {
  const spots = names.map((n) => ({ x: 0, y: -n.h / 2 - 20 })), tries = names.map(around);
  for (let round = 0; round < 6; round++) {
    let moved = false;
    order.forEach((i) => {
      let best = cost(names, spots, i, field);
      for (const spot of tries[i]) {
        const was = spots[i];
        spots[i] = spot;
        const now = cost(names, spots, i, field);
        if (now < best - 0.01) {
          best = now;
          moved = true;
        } else spots[i] = was;
      }
    });
    if (!moved) break;
  }
  return spots;
}

/** Where every name goes. If moving them in turn gets stuck on a bad place, start again from the other end. */
export function arrange(names: Named[], field: Field): Point[] {
  const order = names.map((_, i) => i), worst = (spots: Point[]) => Math.max(...order.map((i) => cost(names, spots, i, field)));
  const first = settle(names, field, order);
  if (worst(first) < FAR) return first;
  const second = settle(names, field, order.toReversed());
  return worst(second) < worst(first) ? second : first;
}
