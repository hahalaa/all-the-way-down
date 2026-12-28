import { describe, expect, it } from 'vitest';
import { assemble, Cpu } from '../src/model/riscv';
import { addressOf, home, PAGE, PhysicalMemory } from '../src/model/memory';
import { Heap } from '../src/model/heap';
import { addBits, conduction, fullAdder, nand, settle, still } from '../src/model/logic';
import { KEYS, System } from '../src/model/system';
import { CLAIMS } from '../src/content/claims';
import { PARTS } from '../src/parts';
import { PAGE as PLAYGROUND } from '../src/content/playground';
import { STOPS } from '../src/content/stops';
import { QUESTIONS } from '../src/content/what-if';
import { NotesApp, REGIONS, takeJourney } from '../src/model/app';

const LETTERS = [...'abcdefghijklmnopqrstuvwxyz'];
/** A small repeatable random source, so a failure can be replayed. */
const random = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;

describe('processor', () => {
  const one = (text: string) => assemble(text, 0x1000)[0].word;
  it('produces the published encodings', () => {
    expect(one('addi a0, a0, -32')).toBe(0xfe050513);
    expect(one('ecall')).toBe(0x00000073);
    expect(one('jalr zero, ra, 0')).toBe(0x00008067);
    expect(one('add a0, a1, a2')).toBe(0x00c58533);
    expect(one('sd ra, 8(sp)')).toBe(0x00113423);
    expect(one('ld ra, 8(sp)')).toBe(0x00813083);
    expect(one('sb a0, -1(sp)')).toBe(0xfea10fa3);
  });
  it('runs loops, branches both ways and wraps at 64 bits', () => {
    const words = assemble('addi t0, zero, 5\nloop:\nadd a0, a0, t0\naddi t0, t0, -1\nbne t0, zero, loop\naddi a1, zero, -1\naddi a1, a1, 1\necall', 0);
    const cpu = new Cpu({ fetch: (at: number) => words[at / 4].word } as never);
    while (!cpu.step());
    expect([cpu.get('a0'), cpu.get('a1'), cpu.get('zero')]).toEqual([15, 0, 0]);
  });
  it('refuses what it does not know', () => {
    expect(() => new Cpu({ fetch: () => 0xffffffff } as never).step()).toThrow('not supported');
    expect(() => one('mul a0, a0, a0')).toThrow('Unknown instruction');
    expect(() => one('addi a0, a0, 4000')).toThrow('out of range');
  });
});

describe('heap', () => {
  it('stays consistent through 10,000 random calls', () => {
    const words = new Map<number, bigint>();
    const heap = new Heap({ read64: (at) => words.get(at) ?? 0n, write64: (at, v) => void words.set(at, v) }, 0x1000, 8192);
    const rand = random(7);
    const live = new Map<number, number>();
    let refused = 0;
    for (let i = 0; i < 10_000; i++) {
      if (rand() < 0.52 || !live.size) {
        const want = 1 + Math.floor(rand() * 400);
        const biggest = Math.max(0, ...heap.blocks().filter((b) => !b.used).map((b) => b.size));
        const { at } = heap.allocate(want);
        expect(at === 0).toBe(biggest < Math.ceil(want / 16) * 16);
        if (at) live.set(at, want);
        else refused++;
      } else {
        const at = [...live.keys()][Math.floor(rand() * live.size)];
        heap.free(at);
        live.delete(at);
        expect(() => heap.free(at)).toThrow();
      }
      const blocks = heap.blocks();
      const used = blocks.filter((b) => b.used);
      expect(new Set(used.map((b) => b.at))).toEqual(new Set(live.keys()));
      expect(used.every((b) => b.size >= live.get(b.at)! && b.at % 16 === 0)).toBe(true);
      expect(blocks.reduce((n, b) => n + b.size + Heap.HEADER, 0)).toBe(8192);
      expect(blocks.some((b, k) => !b.used && blocks[k + 1]?.used === false)).toBe(false);
    }
    expect(refused).toBeGreaterThan(10);
  });
});

describe('memory', () => {
  it('gives every address its own home in the chips', () => {
    const rand = random(3);
    for (let i = 0; i < 5000; i++) {
      const pa = Math.floor(rand() * PhysicalMemory.SIZE);
      expect(addressOf(home(pa))).toBe(pa);
    }
    const last = home(PhysicalMemory.SIZE - 1);
    expect(last).toEqual({ stick: 1, half: 1, chip: 7, bankGroup: 7, bank: 3, row: 65535, column: 1023 });
  });
  it('faults on pages the program does not have or may not write', () => {
    const { space } = new NotesApp();
    expect(() => space.read8(0x50000)).toThrow('Page fault');
    expect(() => space.read8(-1)).toThrow('Page fault');
    expect(() => space.write8(REGIONS[0].from, 1)).toThrow('Page fault');
  });
  it('scatters neighbouring pages', () => {
    const { space } = new NotesApp();
    const frames = REGIONS.map((r) => space.translate(r.from).pa / PAGE);
    expect(new Set(frames).size).toBe(4);
    expect(frames).not.toEqual([...frames].sort((a, b) => a - b));
  });
});

describe('logic', () => {
  it('keeps a bit in the loop of gates until it is told to store another', () => {
    for (const bit of [0, 1]) for (const kept of [0, 1]) {
      const held = settle({ ...still(kept), a: bit });
      expect([held.sum, held.bit]).toEqual([bit, kept]);
      const stored = settle({ ...held, store: 1 });
      expect(stored.bit).toBe(bit);
      expect(settle({ ...settle({ ...stored, store: 0 }), a: 1 - bit }).bit).toBe(bit);
    }
  });
  it('builds NAND and addition from switches', () => {
    expect([nand(0, 0), nand(0, 1), nand(1, 0), nand(1, 1)]).toEqual([1, 1, 1, 0]);
    for (let i = 0; i < 8; i++) {
      const [a, b, c] = [i & 1, (i >> 1) & 1, i >> 2];
      const r = fullAdder(a, b, c);
      expect(r.sum + 2 * r.carry).toBe(a + b + c);
    }
  });
  it('conducts more as the gate voltage rises', () => {
    for (let v = 0; v < 0.7; v += 0.05) expect(conduction(v + 0.05)).toBeGreaterThan(conduction(v));
    expect(conduction(0)).toBeLessThan(0.001);
  });
});

describe('operating system', () => {
  it('never runs a program on two cores, and gives everyone ready a turn', () => {
    const os = new System();
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const cores = [0, 1, 2, 3].map((c) => os.on(c)!.name);
      expect(new Set(cores).size).toBe(4);
      cores.forEach((n) => seen.add(n));
      os.tick(i % 4);
    }
    expect(seen.has('notes')).toBe(false);
    expect(os.wake('a key').map((p) => p.name)).toEqual(['notes']);
    os.tick(0);
    expect(os.on(0)!.name).toBe('notes');
  });
});

describe('one key press', () => {
  it.each(LETTERS)('%s becomes a capital and lands where the lens says', (letter) => {
    const j = takeJourney(letter);
    expect(j.capital).toBe(letter.toUpperCase());
    expect(j.before ^ j.after).toBe(32);
    expect(j.instruction.word).toBe(0xfe050513);
    expect(addBits(j.before, -32 & 255).value).toBe(j.after);
    expect(j.text).toBe(`ALL THE WAY DOWN${j.capital}`);
    expect(j.lines).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 1]);

    // The code, the program's view, the page table and the chips must all agree.
    const app = new NotesApp();
    app.press(letter.charCodeAt(0));
    expect(app.note.at + app.note.length - 1).toBe(j.va);
    const block = j.blocks.after.find((b) => b.at === j.newNote)!;
    expect(j.va).toBe(block.at + 16);
    expect(j.va).toBeLessThan(block.at + block.size);
    expect(j.pa % PAGE).toBe(j.va % PAGE);
    expect(Number(j.walk.at(-1)!.entry >> 10n) * PAGE + (j.va % PAGE)).toBe(j.pa);
    expect(app.mem.read8(addressOf(j.home))).toBe(j.capital.charCodeAt(0));
  });
  it('needs a bigger block, skips a gap that is too small, and leaves the old bytes behind', () => {
    const j = takeJourney('q');
    expect(j.passed.map((b) => b.size)).toEqual([16]);
    expect(j.blocks.during.filter((b) => b.used)).toHaveLength(6 - 1);
    expect(j.blocks.after.find((b) => b.at === j.oldNote)!.used).toBe(false);
    const old = j.heapBytes.slice(j.oldNote - REGIONS[2].from, j.oldNote - REGIONS[2].from + 16);
    expect(String.fromCharCode(...old)).toBe('ALL THE WAY DOWN');
  });
  it('leaves other keys alone', () => {
    const app = new NotesApp();
    for (const c of '7?Z ') app.press(c.charCodeAt(0));
    expect(app.drawn).toBe('ALL THE WAY DOWN7?Z ');
  });
});

describe('sources', () => {
  it('gives every claim in the journey a checked source, and lists none that is unused', () => {
    const used = new Set([...STOPS, PLAYGROUND, ...QUESTIONS, ...PARTS.values()].flatMap((s) => s.claims));
    expect([...used].sort()).toEqual(Object.keys(CLAIMS).sort());
    for (const c of Object.values(CLAIMS)) {
      expect(c.sources.length).toBeGreaterThan(0);
      for (const s of c.sources) expect(s.url).toMatch(/^https:\/\//);
    }
  });
  it('tells the same story as the model, for every key', () => {
    expect([...KEYS.keys()].filter((k) => !/[a-z]/.test(k)).length).toBeGreaterThanOrEqual(20);
    for (const letter of KEYS.keys()) {
      const j = takeJourney(letter), all = STOPS.map((s) => [...s.text(j), s.fine(j), s.picture(j)].join(' ')).join(' ');
      expect(all).toContain(`key number ${j.key}`);
      // Only letters change. The app compares anything else and leaves it alone.
      expect(j.after).toBe(/[a-z]/.test(letter) ? j.before - 32 : j.before);
      expect(j.lines.includes(3)).toBe(j.changes);
      expect((j.before >> j.column) & 1).toBe(1);
      expect(j.text).toBe(`ALL THE WAY DOWN${j.capital}`);
      expect(all).toContain(`0x${j.pa.toString(16).toUpperCase()}`);
      expect(all).not.toMatch(/undefined|NaN/);
    }
  });
});
