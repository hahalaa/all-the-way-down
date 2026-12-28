import { describe, expect, it } from 'vitest';
import { KEYS } from '../src/model/system';
import { layers, pitch, tone } from '../src/sound';

describe('sound', () => {
  it('gives every key a note of its own, within hearing of a small speaker', () => {
    const all = [...KEYS.keys()].map(pitch);
    expect(new Set(all.map(Math.round)).size).toBe(all.length);
    expect(Math.min(...all)).toBeGreaterThan(140);
    expect(Math.max(...all)).toBeLessThan(2100);
    for (const k of KEYS.keys()) for (let step = 1; step <= 10; step++) expect(tone(k, step)).toBeGreaterThan(tone(k, step - 1) * (step > 1 ? 1 : 0));
  });
  it('changes on the way down, and is almost silent at the electrons', () => {
    const loud = (metres: number) => Object.values(layers(metres)).reduce((a, b) => a + b);
    expect(layers(2)).toMatchObject({ room: 1, chip: 0, deep: 0 });
    expect(layers(0.2).fans).toBeGreaterThan(layers(0.2).room);
    expect(layers(0.005).chip).toBeGreaterThan(0.5);
    expect(loud(1e-8)).toBeLessThan(0.25);
  });
});
