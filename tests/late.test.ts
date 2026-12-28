import { describe, expect, it, vi } from 'vitest';
import type { Exhibit } from '../src/scene/exhibit';
import { takeJourney, type Journey } from '../src/model/app';

const seen: string[] = [];
vi.mock('../src/scene/more', () => ({
  buildMore: async function* () {
    yield { id: 'late', root: {}, moves: {}, prepare: (j: Journey) => seen.push(j.letter), pose: () => {} } as unknown as Exhibit;
  },
}));

describe('a scene that is still being built', () => {
  it('shows the key that was pressed in the meantime', async () => {
    const { Director } = await import('../src/scene/journey');
    const d = Object.assign(Object.create(Director.prototype), {
      journey: takeJourney('a'), pc: { inside: {}, pieces: {} }, worlds: { switch: {}, desk: {} }, from: {}, to: {}, moves: {}, exhibits: new Map(),
      stage: { adopt: async () => void (d.journey = takeJourney('7')) },
    });
    await d.more(() => {});
    expect(seen.at(-1)).toBe('7');
  });
});
