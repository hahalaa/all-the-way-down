import { expect, it } from 'vitest';
import { arrange, boxOf, cost, joint, through, type Box, type Named } from '../src/labels';

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const field = { inside: box(0, 0, 700, 500), taken: [box(560, 380, 140, 120)] };

it('measures how much of a line runs through a box', () => {
  expect(through({ x: 0, y: 5 }, { x: 100, y: 5 }, box(20, 0, 30, 10))).toBeCloseTo(30);
  expect(through({ x: 0, y: 15 }, { x: 100, y: 15 }, box(20, 0, 30, 10))).toBe(0);
  expect(through({ x: 25, y: -5 }, { x: 25, y: 50 }, box(20, 0, 30, 10))).toBeCloseTo(10);
});

it('puts each name near its dot, off the other parts and out of the way', () => {
  // A long card with two small parts just under it, where a name straight above would sit on the card.
  const names: Named[] = [
    { dot: { x: 300, y: 215 }, w: 95, h: 34, part: [box(100, 190, 400, 40)] },
    { dot: { x: 250, y: 250 }, w: 52, h: 34, part: [box(200, 240, 90, 25)] },
    { dot: { x: 420, y: 250 }, w: 70, h: 34, part: [box(390, 238, 60, 40)] },
    { dot: { x: 590, y: 360 }, w: 80, h: 34, part: [] },
  ];
  const spots = arrange(names, field);
  names.forEach((n, i) => {
    const b = boxOf(n, spots[i]), end = joint(b, n.dot);
    expect(cost(names, spots, i, field)).toBeLessThan(100);
    expect(Math.hypot(end.x - n.dot.x, end.y - n.dot.y)).toBeLessThan(50);
    if (i) expect(b.y >= 230 || b.y + b.h <= 190, 'off the card').toBe(true);
  });
});
