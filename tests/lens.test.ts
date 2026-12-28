/** The code, the program's own view, the page table, the chips and the Software Lens must tell one story. */
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { CODE, NotesApp, REGIONS, takeJourney } from '../src/model/app';
import { addressOf, home, PAGE, type PhysicalMemory } from '../src/model/memory';
import { KEYS } from '../src/model/system';
import { memoryStick } from '../src/scene/computer';
import { buildLens } from '../src/scene/software';

/** A second page walk, written from the Sv39 layout and reading only the chips. */
function walk(mem: PhysicalMemory, root: number, va: number): number {
  let table = root;
  for (const shift of [30, 21, 12]) {
    const at = table + ((va / 2 ** shift) & 511) * 8;
    let entry = 0n;
    for (let i = 7; i >= 0; i--) entry = (entry << 8n) | BigInt(mem.read8(addressOf(home(at + i))));
    table = Number((entry >> 10n) & (2n ** 44n - 1n)) * PAGE;
  }
  return table + (va % PAGE);
}

describe('every view of memory agrees', () => {
  it('for every byte of the code, data, heap and stack', () => {
    const app = new NotesApp();
    app.press('k'.charCodeAt(0));
    const code = new Map(app.words.flatMap((w) => [0, 1, 2, 3].map((i) => [w.at + i, (w.word >>> (8 * i)) & 255])));
    const places = new Set<string>(), wrong: string[] = [];
    for (const r of REGIONS) for (let va = r.from; va < r.to; va++) {
      const pa = walk(app.mem, app.space.root, va), at = home(pa), seen = app.mem.read8(addressOf(at));
      places.add(JSON.stringify(at));
      if (app.space.translate(va, r.name === 'code' ? 8 : 2).pa !== pa) wrong.push(`${r.name} ${va}: page table`);
      if (r.name === 'code' ? seen !== (code.get(va) ?? 0) : seen !== app.space.read8(va)) wrong.push(`${r.name} ${va}: byte`);
    }
    expect(wrong).toEqual([]);
    expect(code.size).toBeGreaterThan(100);
    expect(places.size).toBe(4 * PAGE);
  });

  describe('on the cards of the Software Lens', () => {
    let drawn: string[] = [];
    beforeAll(() => {
      const pen = new Proxy({}, { get: (_, k) => (k === 'fillText' ? (t: string) => drawn.push(t) : () => ({})), set: () => true });
      vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen }) });
    });
    afterAll(() => vi.unstubAllGlobals());

    it.each([...KEYS.keys()])('for %s', (letter) => {
      const j = takeJourney(letter);
      const app = new NotesApp();
      const stored: number[] = [];
      app.press(letter.charCodeAt(0), (w) => {
        if (w.line === 9 && w.text.startsWith('sb')) stored.push(app.cpu.get('t0'));
      });
      // The line of code that is lit writes to this address, and nothing else does.
      expect(stored).toEqual([j.va]);
      const pa = walk(app.mem, app.space.root, j.va), hex = (n: number) => `0x${n.toString(16).toUpperCase()}`;
      const frames = REGIONS.map((r) => walk(app.mem, app.space.root, r.from) / PAGE);

      expect(j.pages).toEqual(frames);
      const lens = buildLens(new THREE.Group(), { value: 0 });
      lens.prepare(j);
      for (const landscape of [true, false]) {
        drawn = [];
        lens.pose({ out: 1, lift: 0, quiet: 0 }, 6, landscape);
        const all = drawn.join('\n');
        expect(drawn).toContain(CODE[8]);
        expect(drawn).toContain(`address ${hex(j.va)}`);
        expect(drawn).toContain(hex(pa));
        expect(all).toContain(hex(Math.floor(j.va / PAGE)));
        expect(all).toContain(hex(Math.floor(pa / PAGE)));
        expect(drawn.filter((t) => t.length === 1).join('')).toBe(j.text);
        if (landscape) for (const r of REGIONS) expect(drawn).toContain(hex(r.from));
        if (landscape) expect(drawn).toContain(hex(frames[0]));
      }
      // The chip that opens is the one that holds the byte.
      const chip = memoryStick().chips[home(pa).chip];
      expect(lens.open.group.position.x).toBe(chip.position.x);
      expect(app.mem.read8(pa)).toBe(j.capital.charCodeAt(0));
    });
  });
});
