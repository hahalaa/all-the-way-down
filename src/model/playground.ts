/**
 * The program behind the stack and heap playground. It is one RISC-V function that keeps asking what to do next, so every
 * call, return, new object and free is carried out by real instructions on the model processor, in the program's own memory.
 */
import { AddressSpace, FrameAllocator, home, PAGE, PhysicalMemory, R, W, X } from './memory';
import { Heap, type Block } from './heap';
import { assemble, Cpu, type Word } from './riscv';

/** What the visitor can do. `slot` is one of the current function's three variables. */
export type Step = { do: 'call' | 'return' } | { do: 'new'; size: number } | { do: 'free' | 'use' | 'lose'; slot: number };

const PROGRAM = `
enter:
  addi sp, sp, -32
  sd ra, 24(sp)
  sd zero, 16(sp)
  sd zero, 8(sp)
  sd zero, 0(sp)
next:
  addi a7, zero, 1
  ecall
  jalr zero, a0, 0
call:
  jal ra, enter
  jal zero, next
return:
  ld ra, 24(sp)
  addi sp, sp, 32
  jalr zero, ra, 0
new:
  addi a0, a2, 0
  addi a7, zero, 100
  ecall
  add t0, sp, a1
  sd a0, 0(t0)
  jal zero, next
free:
  add t0, sp, a1
  ld a0, 0(t0)
  addi a7, zero, 101
  ecall
  jal zero, next
use:
  add t0, sp, a1
  ld t1, 0(t0)
  lbu a0, 0(t1)
  jal zero, next
lose:
  add t0, sp, a1
  sd zero, 0(t0)
  jal zero, next
`;
const CODE_AT = 0x10000, HEAP_AT = 0x20000, STACK_TOP = 0x3ffffff000;
export const FRAME = 32, SLOTS = 3, HEAP_SIZE = 320, STACK_SIZE = PAGE;

/** Each function calls the next. The last one calls itself. */
export const FUNCTIONS = ['main', 'makeCake', 'mixBatter', 'crackEgg'];
const nameAt = (depth: number) => FUNCTIONS[Math.min(depth, FUNCTIONS.length - 1)];
/** What goes in each new object, cut to fit. */
const THINGS: [string, string][] = [
  ['cake', 'cake, three layers, lemon, best eaten while it is warm'], ['bowl', 'bowl, blue, chipped rim, holds two litres of batter'], ['eggs', 'eggs, half a dozen, one of them is cracked'],
  ['milk', 'milk, a cup, taken out of the fridge an hour ago'], ['flour', 'flour, 200 grams, sifted twice to keep the lumps out'], ['sugar', 'sugar, brown, a bit more than the recipe says'],
  ['jam', 'jam, raspberry, from the jar at the back'], ['spoon', 'spoon, wooden, older than anybody can remember'],
];
const nameOf = (made: number) => THINGS[made % THINGS.length][0] + (made < THINGS.length ? '' : Math.floor(made / THINGS.length) + 1);

/** One of a function's variables, read back from the stack. `made` counts the objects, so it tells two of the same name apart. */
export type Variable = { name: string; made: number; points: number; state: 'live' | 'freed' };
export type Frame = { name: string; at: number; back: string; slots: (Variable | undefined)[] };
export type Piece = Block & { name: string; made: number; lost: boolean };
export type State = {
  frames: Frame[]; blocks: Piece[]; bytes: Uint8Array;
  /** How the last step went. `reused` names the object that now owns the bytes a stale pointer leads to. */
  event: { kind: 'start' | 'call' | 'return' | 'new' | 'free' | 'use' | 'lose' | 'no room' | 'overflow' | 'stale' | 'freed twice' | 'end'; name?: string; size?: number; read?: string; reused?: string; lost: string[]; free?: number; biggest?: number };
  /** The program written so far, and which line ran last. */
  code: { text: string; depth: number }[];
  /** The instructions the last step ran. */
  ran: Word[];
  /** Set once the program has ended or crashed. */
  over: boolean;
};

export class Playground {
  private mem = new PhysicalMemory();
  readonly space = new AddressSpace(this.mem, new FrameAllocator());
  private heap: Heap;
  private words = assemble(PROGRAM, CODE_AT);
  private cpu: Cpu;
  private labels = Object.fromEntries(['call', 'return', 'new', 'free', 'use', 'lose'].map((l) => [l, this.words.find((w) => w.label === l)!.at]));
  /** Every object ever made, newest last: its name, where it was, and which variable was given it. */
  private things: { name: string; at: number; size: number; live: boolean }[] = [];
  /** Which object each variable was last given. Kept outside the model, because a real program does not know this either. */
  private given = new Map<number, number>();
  private code: State['code'] = [{ text: 'main():', depth: 0 }];
  private event: State['event'] = { kind: 'start', lost: [] };
  private ran: Word[] = [];
  private over = false;

  constructor(steps: Step[] = []) {
    const { space } = this;
    space.map(CODE_AT, R | X);
    space.map(HEAP_AT, R | W);
    space.map(STACK_TOP - STACK_SIZE, R | W);
    this.heap = new Heap(space, HEAP_AT, HEAP_SIZE);
    for (const w of this.words) for (let i = 0; i < 4; i++) this.mem.write8(space.translate(w.at + i, X).pa, (w.word >>> (8 * i)) & 255);
    this.cpu = new Cpu({
      fetch: (at) => [3, 2, 1, 0].reduce((v, i) => (v << 8) | this.mem.read8(space.translate(at + i, X).pa), 0),
      read: (at, size) => space.read(at, size), write: (at, size, v) => space.write(at, size, v),
    });
    this.cpu.pc = CODE_AT;
    this.cpu.set('sp', STACK_TOP);
    this.run();
    for (const s of steps) this.take(s);
  }

  private get depth(): number {
    return (STACK_TOP - this.cpu.get('sp')) / FRAME - 1;
  }
  /** Run until the program asks what to do next. Returns whether it got that far: main may return first. */
  private run(): boolean {
    this.ran = [];
    for (;;) {
      // main was called by nobody, so its way back leads to address 0.
      if (this.cpu.pc === 0) return false;
      this.ran.push(this.words[(this.cpu.pc - CODE_AT) / 4]);
      if (!this.cpu.step()) continue;
      const service = this.cpu.get('a7'), a0 = this.cpu.get('a0');
      if (service === 1) return true;
      if (service === 100) this.cpu.set('a0', this.heap.allocate(a0).at);
      else this.heap.free(a0);
    }
  }

  private slots(depth: number): number[] {
    const sp = STACK_TOP - (depth + 1) * FRAME;
    return Array.from({ length: SLOTS }, (_, i) => sp + 16 - i * 8);
  }
  private variable(at: number): Variable | undefined {
    const points = Number(this.space.read64(at)), made = this.given.get(at);
    if (!points || made === undefined) return undefined;
    const t = this.things[made];
    return { name: t.name, made, points, state: t.live ? 'live' : 'freed' };
  }
  /** Whether this step makes sense now. The buttons ask, and a damaged link is checked with it. */
  can(s: Step): boolean {
    if (this.over) return false;
    const slots = this.slots(this.depth).map((at) => this.variable(at));
    if (s.do === 'new') return slots.includes(undefined) && [16, 32, 64].includes(s.size);
    return !('slot' in s) || !!slots[s.slot];
  }

  take(s: Step): boolean {
    if (!this.can(s)) return false;
    const { cpu, space, depth } = this, at = this.slots(depth), before = this.lost(), name = nameAt(depth);
    const slot = 'slot' in s ? s.slot : at.findIndex((a) => !this.variable(a)), held = 'slot' in s ? this.variable(at[slot])! : undefined;
    const write = (text: string, d = depth + 1) => this.code.push({ text, depth: d });
    cpu.set('a0', this.labels[s.do]);
    cpu.set('a1', slot < 0 ? 0 : at[slot] - cpu.get('sp'));
    cpu.set('a2', s.do === 'new' ? s.size : 0);
    const done = (event: Omit<State['event'], 'lost'>) => {
      const was = new Set(before);
      this.event = { ...event, lost: this.lost().filter((n) => !was.has(n)).map((n) => this.things[n].name) };
      return true;
    };
    const crash = (event: Omit<State['event'], 'lost'>) => {
      this.over = true;
      return done(event);
    };
    switch (s.do) {
      case 'call':
        write(`${nameAt(depth + 1)}():`);
        try {
          this.run();
        } catch (e) {
          // The new frame would lie on a page the program does not have.
          if (!/Page fault/.test(String(e))) throw e;
          return crash({ kind: 'overflow', name: nameAt(depth + 1) });
        }
        return done({ kind: 'call', name: nameAt(depth + 1) });
      case 'return':
        write('return');
        if (!this.run()) return crash({ kind: 'end', name });
        for (const a of at) this.given.delete(a);
        return done({ kind: 'return', name });
      case 'new': {
        const made = this.things.length, thing = nameOf(made);
        write(`${thing} = new(${s.size})`);
        this.run();
        const got = Number(space.read64(at[slot]));
        if (!got) {
          const gaps = this.heap.blocks().filter((b) => !b.used).map((b) => b.size);
          return done({ kind: 'no room', name: thing, size: s.size, free: gaps.reduce((a, b) => a + b, 0), biggest: Math.max(0, ...gaps) });
        }
        this.things.push({ name: thing, at: got, size: s.size, live: true });
        this.given.set(at[slot], made);
        const text = THINGS[made % THINGS.length][1].slice(0, s.size);
        for (let i = 0; i < s.size; i++) space.write8(got + i, text.charCodeAt(i) || 0);
        return done({ kind: 'new', name: thing, size: s.size });
      }
      case 'free': {
        write(`free(${held!.name})`);
        try {
          this.run();
        } catch (e) {
          if (!/in use/.test(String(e))) throw e;
          return crash({ kind: 'freed twice', name: held!.name });
        }
        // A stale pointer may lead to a block that belongs to another object by now, and then that one is given back.
        const thing = this.things.findLast((t) => t.live && t.at === held!.points)!;
        thing.live = false;
        return done({ kind: 'free', name: held!.name, size: thing.size, reused: held!.state === 'freed' ? thing.name : undefined });
      }
      case 'use': {
        write(`print(${held!.name})`);
        this.run();
        const owner = this.things.find((t) => t.live && held!.points >= t.at && held!.points < t.at + t.size);
        const read = this.text(held!.points, this.things[held!.made].size);
        return done(held!.state === 'live' ? { kind: 'use', name: held!.name, read } : { kind: 'stale', name: held!.name, read, reused: owner?.name });
      }
      case 'lose':
        write(`${held!.name} = nothing`);
        this.run();
        this.given.delete(at[slot]);
        return done({ kind: 'lose', name: held!.name });
    }
  }
  /** The words a program finds where it believes an object is, up to the first byte that is not text. */
  private text(at: number, size: number): string {
    const bytes = Array.from({ length: size }, (_, i) => this.space.read8(at + i)), end = bytes.findIndex((c) => c < 32 || c > 126);
    return String.fromCharCode(...(end < 0 ? bytes : bytes.slice(0, end)));
  }

  /** Objects still in use that no variable leads to. Nothing can ever give them back. */
  private lost(): number[] {
    const reach = new Set<number>();
    if (!(this.over && this.event.kind === 'end')) for (let d = 0; d <= this.depth; d++) for (const at of this.slots(d)) {
      const v = this.inside(at) && this.variable(at);
      if (v) reach.add(v.made);
    }
    return this.things.flatMap((t, i) => (t.live && !reach.has(i) ? [i] : []));
  }
  private inside(at: number): boolean {
    return at >= STACK_TOP - STACK_SIZE;
  }

  get state(): State {
    const lost = new Set(this.lost()), frames: Frame[] = [];
    for (let d = 0; d <= this.depth; d++) {
      const at = STACK_TOP - (d + 1) * FRAME;
      if (this.inside(at)) frames.push({ name: nameAt(d), at, back: d ? nameAt(d - 1) : '', slots: this.slots(d).map((a) => this.variable(a)) });
    }
    return {
      frames, bytes: Uint8Array.from({ length: HEAP_SIZE }, (_, i) => this.space.read8(HEAP_AT + i)),
      blocks: this.heap.blocks().map((b) => {
        const made = this.things.findLastIndex((t) => t.at === b.at && t.live);
        return { ...b, made, name: b.used ? this.things[made].name : '', lost: lost.has(made) };
      }),
      event: this.event, code: this.code, ran: this.ran, over: this.over,
    };
  }
  /** Where a byte of the program's memory really is. */
  home(va: number) {
    return home(this.space.translate(va).pa);
  }
}

// ---------------------------------------------------------------- Links

const SIZES: Record<string, number> = { 1: 16, 2: 32, 4: 64 };
/** The steps as a short text that fits in a link: c and r for call and return, 1, 2 and 4 for a new object, and f, u or x with a slot. */
export const pack = (steps: Step[]): string => steps.map((s) => ('slot' in s ? { free: 'f', use: 'u', lose: 'x' }[s.do] + s.slot : s.do === 'new' ? s.size / 16 : s.do[0])).join('');
/** Reads a link. Anything that makes no sense ends it there, so a damaged link still opens on what came before. */
export function unpack(text: string): Step[] {
  const steps: Step[] = [], play = new Playground();
  for (const [word] of text.slice(0, 600).matchAll(/[cr124]|[fux][0-2]|./g)) {
    const k = word[0], slot = Number(word[1]);
    const s: Step | undefined = k === 'c' ? { do: 'call' } : k === 'r' ? { do: 'return' } : SIZES[k] ? { do: 'new', size: SIZES[k] } : word.length === 2 ? { do: ({ f: 'free', u: 'use', x: 'lose' } as const)[k as 'f']!, slot } : undefined;
    if (!s || !play.take(s)) break;
    steps.push(s);
  }
  return steps;
}

/** Things worth seeing, ready to run. */
export const SHOWS = [
  { name: 'Forget to give back', steps: 'c2r1c2rc2r' },
  { name: 'Gaps too small to use', steps: '221c221f0x04' },
  { name: 'Use it after freeing', steps: '2f0u01u0' },
  { name: 'Calls that never stop', steps: 'c'.repeat(128) },
] as const;
