/** The notes app: its code, the memory it lives in, and a recording of what one key press makes it do. */
import { AddressSpace, FrameAllocator, home, PAGE, PhysicalMemory, R, W, X, type Home, type Walk } from './memory';
import { Heap, type Block } from './heap';
import { assemble, Cpu, type Word } from './riscv';
import { driver, keyNumber } from './system';

/** What the visitor reads. Line numbers match the `@n` marks in the machine code below. */
export const CODE = [
  'letter = wait_for_key()',
  "if letter is 'a' to 'z':",
  '    letter = letter - 32',
  'if length == capacity:',
  '    bigger = allocate(capacity * 2)',
  '    copy(note, bigger, length)',
  '    free(note)',
  '    note = bigger, capacity doubles',
  'note[length] = letter',
  'draw(note)',
];

/** Exactly 16 characters, so the first block is full when the visitor's key arrives. */
export const NOTE = 'ALL THE WAY DOWN';

const PROGRAM = `
  addi sp, sp, -32
  addi a0, zero, 48
  jal ra, allocate
  addi a0, zero, 16
  jal ra, allocate
  sd a0, 0(sp)
  sd zero, 8(sp)
  addi t0, zero, 16
  sd t0, 16(sp)
  addi a0, zero, 32
  jal ra, allocate
  addi a0, zero, 16
  jal ra, allocate
  addi s1, a0, 0
  addi a0, zero, 64
  jal ra, allocate
  addi a0, s1, 0
  jal ra, free
again:
  @1
  addi a7, zero, 1
  ecall
  @2
  addi t0, zero, 97
  blt a0, t0, ready
  addi t0, zero, 122
  blt t0, a0, ready
  @3
  addi a0, a0, -32
ready:
  @0
  addi s0, a0, 0
  @4
  ld a1, 8(sp)
  ld a2, 16(sp)
  bne a1, a2, room
  @5
  slli a0, a2, 1
  jal ra, allocate
  @6
  ld t0, 0(sp)
  addi t1, a0, 0
  ld t2, 8(sp)
  add t2, t0, t2
copy:
  lbu t3, 0(t0)
  sb t3, 0(t1)
  addi t0, t0, 1
  addi t1, t1, 1
  bne t0, t2, copy
  @7
  addi s1, a0, 0
  ld a0, 0(sp)
  jal ra, free
  @8
  sd s1, 0(sp)
  ld a2, 16(sp)
  slli a2, a2, 1
  sd a2, 16(sp)
room:
  @9
  ld a0, 0(sp)
  ld a1, 8(sp)
  add t0, a0, a1
  sb s0, 0(t0)
  addi a1, a1, 1
  sd a1, 8(sp)
  @10
  addi a7, zero, 2
  ecall
  jal zero, again
allocate:
  @0
  addi a7, zero, 100
  ecall
  jalr zero, ra, 0
free:
  addi a7, zero, 101
  ecall
  jalr zero, ra, 0
`;

const CODE_AT = 0x10000, DATA_AT = 0x12000, HEAP_AT = 0x20000, STACK_TOP = 0x3ffffff000;
type Region = { name: 'code' | 'data' | 'heap' | 'stack'; from: number; to: number };
export const REGIONS: Region[] = [
  { name: 'code', from: CODE_AT, to: CODE_AT + PAGE },
  { name: 'data', from: DATA_AT, to: DATA_AT + PAGE },
  { name: 'heap', from: HEAP_AT, to: HEAP_AT + PAGE },
  { name: 'stack', from: STACK_TOP - PAGE, to: STACK_TOP },
];

export class NotesApp {
  readonly mem = new PhysicalMemory();
  readonly space: AddressSpace;
  readonly heap: Heap;
  readonly words: Word[];
  readonly cpu: Cpu;
  drawn = '';
  private call: ((what: 'allocate' | 'free', at: number, passed: Block[]) => void) | undefined;

  constructor() {
    this.space = new AddressSpace(this.mem, new FrameAllocator());
    const flags = { code: R | X, data: R | W, heap: R | W, stack: R | W };
    for (const r of REGIONS) this.space.map(r.from, flags[r.name]);
    this.heap = new Heap(this.space, HEAP_AT, PAGE);
    this.words = assemble(PROGRAM, CODE_AT);
    // The operating system loads the code through its own view, so the program itself cannot write there.
    for (const w of this.words)
      for (let i = 0; i < 4; i++) this.mem.write8(this.space.translate(w.at + i, X).pa, (w.word >>> (8 * i)) & 255);
    this.cpu = new Cpu({
      fetch: (at) => [3, 2, 1, 0].reduce((v, i) => (v << 8) | this.mem.read8(this.space.translate(at + i, X).pa), 0),
      read: (at, size) => this.space.read(at, size),
      write: (at, size, v) => this.space.write(at, size, v),
    });
    this.cpu.pc = CODE_AT;
    this.cpu.set('sp', STACK_TOP);
    this.run();
    // What the app's other blocks hold. The free gap still has the leftovers of whatever used it last.
    const contents = ['font=serif;size=212;margin=300;wrap=8;theme=auto', '', 'all-the-way-down.txt', 'an old search', 'opened today;typed 16 letters;saved twice;nothing to undo yet'];
    this.heap.blocks().slice(0, 5).forEach((b, i) => [...contents[i]].forEach((c, k) => this.space.write8(b.at + k, c.charCodeAt(0))));
    for (const c of NOTE) this.press(c.charCodeAt(0));
  }

  get note(): { at: number; length: number; capacity: number } {
    const sp = this.cpu.get('sp');
    const v = (o: number) => Number(this.space.read64(sp + o));
    return { at: v(0), length: v(8), capacity: v(16) };
  }

  /** Run until the app asks the operating system for another key. */
  private run(each?: (w: Word, before: number) => void): void {
    for (let i = 0; i < 100_000; i++) {
      const w = this.words[(this.cpu.pc - CODE_AT) / 4];
      const before = this.cpu.get('a0');
      const called = this.cpu.step();
      each?.(w, before);
      if (!called) continue;
      const service = this.cpu.get('a7');
      if (service === 1) return;
      if (service === 2) {
        const n = this.note;
        this.drawn = String.fromCharCode(...Array.from({ length: n.length }, (_, k) => this.space.read8(n.at + k)));
      } else if (service === 100) {
        const r = this.heap.allocate(this.cpu.get('a0'));
        if (!r.at) throw new Error('Out of memory');
        this.cpu.set('a0', r.at);
        this.call?.('allocate', r.at, r.passed);
      } else if (service === 101) {
        this.call?.('free', this.cpu.get('a0'), []);
        this.heap.free(this.cpu.get('a0'));
      } else throw new Error(`Unknown service ${service}`);
    }
    throw new Error('The app did not come back for another key');
  }

  press(code: number, each?: (w: Word, before: number) => void, call?: typeof this.call): void {
    this.cpu.set('a0', code);
    this.call = call;
    this.run(each);
    this.call = undefined;
  }
}

/** Everything the scenes, the words and the tests need to know about one key press. All of it is read from the model as it runs. */
export type Journey = {
  key: number;
  letter: string;
  /** What ends up in the note: the capital, or the same character if it was no letter. */
  capital: string;
  /** Whether it was a letter. Anything else only gets compared with `a`, and stays as it is. */
  changes: boolean;
  /** What the arithmetic unit adds to it: 32 less, or for the comparison, the number of `a` less. */
  plus: number;
  /** One bit of it that is 1. For a letter it is the one that changes. */
  column: number;
  instruction: Word;
  before: number;
  after: number;
  /** The lines of the app's code that ran, in order. */
  lines: number[];
  blocks: { during: Block[]; after: Block[] };
  oldNote: number;
  newNote: number;
  passed: Block[];
  heapBytes: Uint8Array;
  /** The letter's address in the program's view, the page table steps, and its place in the chips. */
  va: number;
  walk: Walk;
  pa: number;
  home: Home;
  /** The page of real memory behind the start of each region. */
  pages: number[];
  text: string;
};

export function takeJourney(pressed: string): Journey {
  const key = keyNumber(pressed);
  const letter = driver(key);
  const app = new NotesApp();
  const oldNote = app.note.at;
  const blocks = { during: [] as Block[], after: [] as Block[] };
  let passed: Block[] = [];
  const changes = /[a-z]/.test(letter);
  let sum: { w: Word; before: number; after: number } | undefined;
  const lines: number[] = [];
  app.press(
    letter.charCodeAt(0),
    (w, before) => {
      if (w.line && lines.at(-1) !== w.line) lines.push(w.line);
      if (!sum && (changes ? w.line === 3 : w.text.startsWith('blt'))) sum = { w, before, after: app.cpu.get('a0') };
    },
    (what, _at, skipped) => {
      if (what === 'allocate') {
        passed = skipped;
        blocks.during = app.heap.blocks();
      }
    },
  );
  if (!sum) throw new Error('The app never looked at the key');
  blocks.after = app.heap.blocks();
  const n = app.note;
  const va = n.at + n.length - 1;
  const { pa, walk } = app.space.translate(va);
  return {
    key, letter, capital: String.fromCharCode(sum.after), instruction: sum.w, before: sum.before, after: sum.after,
    changes, plus: changes ? -32 : -97, column: sum.before & 32 ? 5 : 6, lines, blocks, oldNote, newNote: n.at, passed,
    heapBytes: Uint8Array.from({ length: 512 }, (_, i) => app.space.read8(HEAP_AT + i)),
    va, walk, pa, home: home(pa), pages: REGIONS.map((r) => Math.floor(app.space.translate(r.from).pa / PAGE)), text: app.drawn,
  };
}
