import { describe, expect, it } from 'vitest';
import { FRAME, HEAP_SIZE, pack, Playground, SHOWS, STACK_SIZE, unpack, type Step } from '../src/model/playground';
import { Heap } from '../src/model/heap';

const random = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;

/** The same check as `toEqual`, which is slow enough to matter when it runs 60,000 times. It is only asked to explain a difference. */
const same = (got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) expect(got).toEqual(want);
};

describe('stack and heap playground', () => {
  it('behaves through 10,000 random steps: nothing overlaps, and leaks, gaps, stale pointers and overflows appear exactly when they should', () => {
    const rand = random(11), seen = new Set<string>();
    for (let steps = 0; steps < 10_000; ) {
      const play = new Playground();
      // What should be true, worked out separately from the model: which object each variable was given, and which objects are in use.
      const frames: (number | undefined)[][] = [[undefined, undefined, undefined]], live = new Map<number, { at: number; size: number }>(), at: number[] = [];
      let made = 0;
      // Some programs mostly call, so that the stack runs out in some of them.
      const calls = rand() < 0.1 ? 0.97 : 0.2;
      for (let n = 0, over = false; n < 300 && !over; n++) {
        const now = frames.at(-1)!, slot = Math.floor(rand() * 3), r = rand();
        const s: Step = r < calls ? { do: 'call' } : r < calls + 0.12 ? { do: 'return' } : r < calls + 0.5 ? { do: 'new', size: 16 * 2 ** Math.floor(rand() * 3) } : { do: (['free', 'free', 'use', 'lose'] as const)[Math.floor(rand() * 4)], slot };
        const possible = 'slot' in s ? now[s.slot] !== undefined : s.do !== 'new' || now.includes(undefined);
        expect(play.take(s)).toBe(possible);
        if (!possible) continue;
        steps++;
        const after = play.state, { kind } = after.event;
        over = after.over;
        seen.add(kind);
        if (s.do === 'call') {
          frames.push([undefined, undefined, undefined]);
          expect(kind).toBe(frames.length * FRAME > STACK_SIZE ? 'overflow' : 'call');
        } else if (s.do === 'return') {
          frames.pop();
          expect(kind).toBe(frames.length ? 'return' : 'end');
        } else if (s.do === 'new') {
          // The gaps between the objects in use, worked out from their addresses alone.
          if (kind === 'no room') {
            const edges = [...live.values()].sort((a, b) => a.at - b.at);
            let from = 0x20000, biggest = 0;
            for (const b of [...edges, { at: 0x20000 + HEAP_SIZE + Heap.HEADER, size: 0 }]) {
              biggest = Math.max(biggest, b.at - Heap.HEADER - from - Heap.HEADER);
              from = b.at + b.size;
            }
            expect(biggest).toBeLessThan(s.size);
            expect(after.event.biggest).toBe(Math.max(0, biggest));
          } else {
            const got = after.frames.at(-1)!.slots[now.indexOf(undefined)]!;
            expect(got.made).toBe(made);
            for (const b of live.values()) expect(got.points >= b.at + b.size + Heap.HEADER || got.points + s.size + Heap.HEADER <= b.at).toBe(true);
            live.set(made, { at: got.points, size: s.size });
            at[made] = got.points;
            now[now.indexOf(undefined)] = made++;
          }
        } else if ('slot' in s) {
          const held = now[s.slot]!, owner = [...live].find(([, b]) => b.at === at[held])?.[0];
          if (s.do === 'free') {
            expect(kind).toBe(owner === undefined ? 'freed twice' : 'free');
            if (owner !== undefined) live.delete(owner);
          } else if (s.do === 'use') expect(kind).toBe(live.has(held) ? 'use' : 'stale');
          else now[s.slot] = undefined;
        }
        const reach = new Set(frames.flat());
        same(after.blocks.filter((b) => b.used).map((b) => b.made).sort(), [...live.keys()].sort());
        for (const b of after.blocks) if (b.used) same(b.lost, !reach.has(b.made));
        same(after.blocks.reduce((sum, b) => sum + b.size + Heap.HEADER, 0), HEAP_SIZE);
        if (!after.over) {
          same(after.frames.map((f) => f.slots.map((v) => v?.made)), frames);
          same(after.frames.map((f) => f.at), frames.map((_, d) => 0x3ffffff000 - (d + 1) * FRAME));
        }
      }
    }
    expect([...seen].sort()).toEqual(['call', 'end', 'free', 'freed twice', 'lose', 'new', 'no room', 'overflow', 'return', 'stale', 'use']);
  }, 30_000);

  it('keeps the bytes of a block that was given back, until someone else is given it', () => {
    const play = new Playground(unpack('2f0u0'));
    expect(play.state.event).toMatchObject({ kind: 'stale', name: 'cake', reused: undefined });
    expect(play.state.event.read).toMatch(/^cake, /);
    play.take({ do: 'new', size: 32 });
    play.take({ do: 'use', slot: 0 });
    expect(play.state.event).toMatchObject({ kind: 'stale', reused: 'bowl' });
    expect(play.state.event.read).toMatch(/^bowl, /);
  });

  it('shows what each ready-made program promises', () => {
    const [leak, gaps, stale, endless] = SHOWS.map(({ steps }) => {
      expect(pack(unpack(steps))).toBe(steps);
      return new Playground(unpack(steps)).state;
    });
    expect(leak.blocks.filter((b) => b.lost).length).toBeGreaterThan(1);
    expect(gaps.event.kind).toBe('no room');
    expect(gaps.event.free!).toBeGreaterThanOrEqual(gaps.event.size!);
    expect(stale.event).toMatchObject({ kind: 'stale', reused: 'bowl' });
    expect(endless.event.kind).toBe('overflow');
    expect(endless.frames).toHaveLength(STACK_SIZE / FRAME);
  });

  it('opens a damaged link on whatever part of it makes sense', () => {
    expect(pack(unpack('c2f9<script>'))).toBe('c2');
    expect(unpack('')).toEqual([]);
    expect(unpack('u0')).toEqual([]);
    expect(pack(unpack('rrrr'))).toBe('r');
  });
});
