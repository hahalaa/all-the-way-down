import { describe, expect, test } from 'vitest';
import { STOPS } from '../src/content/stops';
import { outward, PARTS, search } from '../src/parts';

const all = [...PARTS];

describe('the map of parts', () => {
  test.each(all)('%s has its place, its connections and its words', (id, p) => {
    expect(outward(id).at(-1)).toBe('desk');
    for (const other of p.talks ?? []) expect(PARTS.has(other), other).toBe(true);
    expect(p.talks ?? []).not.toContain(id);
    // Either the camera knows which way to look, or a scene does it.
    expect(p.look ?? p.scene).toBeDefined();
    expect(!!p.holds).toBe(!!p.software);
    if (p.watch) expect(STOPS.map((s) => s.id)).toContain(p.watch);
    if (id !== 'desk') expect(p.claims.length).toBeGreaterThan(0);
    for (const text of [p.says, p.software ?? 'None.', ...Object.values(p.more?.works ?? {})]) expect(text).toMatch(/^[A-Z].*\.$/s);
  });
  test('no two parts share a name', () => {
    expect(new Set(all.map(([, p]) => p.name)).size).toBe(all.length);
  });
  test('the main parts answer all six questions', () => {
    for (const id of ['motherboard', 'processor', 'memory-stick', 'graphics-card', 'transistor']) expect(PARTS.get(id)!.more, id).toBeDefined();
  });
});

test('the search finds parts by their other names, best first', () => {
  expect(search('cpu')[0]).toBe('processor');
  expect(search('ram')[0]).toBe('memory-stick');
  expect(search('bios')[0]).toBe('firmware');
  expect(search('Memory chip')[0]).toBe('memory-chip');
  expect(search('wifi')[0]).toBe('network');
  expect(search('zzz')).toEqual([]);
  expect(search('  ')).toEqual([]);
  expect(search('.*')).toEqual([]);
});
