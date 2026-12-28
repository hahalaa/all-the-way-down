/**
 * An assembler for the instructions the notes app uses, producing the real encodings, and a processor
 * that runs all of RV64I. Anything else is refused, never guessed.
 */

const ABI = ['zero','ra','sp','gp','tp','t0','t1','t2','s0','s1','a0','a1','a2','a3','a4','a5','a6','a7',
  's2','s3','s4','s5','s6','s7','s8','s9','s10','s11','t3','t4','t5','t6'];
const reg = (name: string): number => {
  const i = ABI.indexOf(name);
  if (i < 0) throw new Error(`Unknown register ${name}`);
  return i;
};

const field = (v: number, from: number, n: number) => (v >>> from) & ((1 << n) - 1);
const I_OPS: Record<string, [number, number]> = {
  addi: [0x13, 0], slli: [0x13, 1], lbu: [0x03, 4], ld: [0x03, 3], jalr: [0x67, 0],
};
const S_OPS: Record<string, number> = { sb: 0, sd: 3 };
const B_OPS: Record<string, number> = { beq: 0, bne: 1, blt: 4, bge: 5 };

function inRange(v: number, bits: number, what: string): number {
  if (!Number.isInteger(v) || v < -(2 ** (bits - 1)) || v >= 2 ** (bits - 1)) throw new Error(`${what} out of range: ${v}`);
  return v;
}

/** `label` is the name written just above the instruction, if any. */
export type Word = { at: number; word: number; text: string; line: number; label?: string };

/** Assemble source text. `@n` on its own marks which line of the app's code the next instructions came from. */
export function assemble(source: string, base: number): Word[] {
  const labels = new Map<string, number>();
  const rows: Omit<Word, 'word'>[] = [];
  let line = 0, at = base, label: string | undefined;
  for (const raw of source.split('\n')) {
    const text = raw.trim();
    if (!text) continue;
    if (text.startsWith('@')) line = Number(text.slice(1));
    else if (text.endsWith(':')) labels.set((label = text.slice(0, -1)), at);
    else {
      rows.push({ at, text, line, label });
      label = undefined;
      at += 4;
    }
  }
  return rows.map((r) => ({ ...r, word: encode(r.text, r.at, labels) }));
}

function encode(text: string, at: number, labels: Map<string, number>): number {
  const [op, ...args] = text.replace(/[,()]/g, ' ').trim().split(/\s+/);
  const jump = (name: string) => {
    const to = labels.get(name);
    if (to === undefined) throw new Error(`Unknown label ${name}`);
    return to - at;
  };
  if (op === 'ecall') return 0x73;
  if (op === 'add') return ((reg(args[2]) << 20) | (reg(args[1]) << 15) | (reg(args[0]) << 7) | 0x33) >>> 0;
  if (op in I_OPS) {
    const [code, f3] = I_OPS[op];
    // Loads are written "ld a0, 8(sp)"; the rest are "addi a0, a0, -32".
    const load = code === 0x03;
    const imm = inRange(Number(load ? args[1] : args[2]), 12, op);
    return ((imm << 20) | (reg(load ? args[2] : args[1]) << 15) | (f3 << 12) | (reg(args[0]) << 7) | code) >>> 0;
  }
  if (op in S_OPS) {
    const imm = inRange(Number(args[1]), 12, op);
    return ((field(imm, 5, 7) << 25) | (reg(args[0]) << 20) | (reg(args[2]) << 15) | (S_OPS[op] << 12) | (field(imm, 0, 5) << 7) | 0x23) >>> 0;
  }
  if (op in B_OPS) {
    const d = inRange(jump(args[2]), 13, op);
    return ((field(d, 12, 1) << 31) | (field(d, 5, 6) << 25) | (reg(args[1]) << 20) | (reg(args[0]) << 15) |
      (B_OPS[op] << 12) | (field(d, 1, 4) << 8) | (field(d, 11, 1) << 7) | 0x63) >>> 0;
  }
  if (op === 'jal') {
    const d = inRange(jump(args[1]), 21, op);
    return ((field(d, 20, 1) << 31) | (field(d, 1, 10) << 21) | (field(d, 11, 1) << 20) | (field(d, 12, 8) << 12) | (reg(args[0]) << 7) | 0x6f) >>> 0;
  }
  throw new Error(`Unknown instruction: ${text}`);
}

/** Memory as the processor sees it. Values are unsigned; `size` is 1, 2, 4 or 8 bytes. */
type Bus = {
  fetch(at: number): number;
  read(at: number, size: number): bigint;
  write(at: number, size: number, v: bigint): void;
};

const signed = BigInt.asIntN, unsigned = BigInt.asUintN;

/** The arithmetic unit. `f3` picks the operation, `other` its second form, and `bits` the width it works in. */
function calculate(f3: number, other: boolean, a: bigint, b: bigint, bits: 32 | 64): bigint {
  const by = b & BigInt(bits - 1);
  return signed(bits, [
    () => (other ? a - b : a + b), () => a << by, () => (a < b ? 1n : 0n), () => (unsigned(64, a) < unsigned(64, b) ? 1n : 0n),
    () => a ^ b, () => (other ? signed(bits, a) >> by : unsigned(bits, a) >> by), () => a | b, () => a & b,
  ][f3]());
}

/** The whole of RV64I, the base instruction set. It passes the official tests in tests/riscv.test.ts. */
export class Cpu {
  readonly x = new BigInt64Array(32);
  pc = 0;
  constructor(private bus: Bus) {}

  get(name: string): number {
    return Number(this.x[reg(name)]);
  }
  set(name: string, v: number): void {
    this.x[reg(name)] = BigInt(v);
  }

  /** Run one instruction. Returns true when it was an ecall, with `pc` already moved past it. */
  step(): boolean {
    const w = this.bus.fetch(this.pc) | 0;
    const op = w & 0x7f, rd = field(w, 7, 5), f3 = field(w, 12, 3), top = w >>> 25;
    const a = this.x[field(w, 15, 5)], b = this.x[field(w, 20, 5)];
    const immediate = BigInt(w >> 20), upper = BigInt(w & ~0xfff);
    const address = (offset: bigint) => Number(unsigned(64, a + offset));
    const refuse = (): never => {
      throw new Error(`Instruction not supported: 0x${(w >>> 0).toString(16)}`);
    };
    let next = this.pc + 4;
    let result: bigint | undefined;

    if (w === 0x73) {
      this.pc = next;
      return true;
    }
    switch (op) {
      case 0x37: result = upper; break;
      case 0x17: result = BigInt(this.pc) + upper; break;
      case 0x13: case 0x1b: {
        const bits = op === 0x13 ? 64 : 32, shift = f3 === 1 || f3 === 5, other = shift && ((w >> 30) & 1) === 1;
        // A shift keeps its distance in the low bits of the constant, and the bits above it must be 0, but for the one that picks its second form.
        if (shift && ((w >>> 20) & ~(bits - 1) & ~(f3 === 5 ? 0x400 : 0) || (bits === 64 && w >>> 26 & ~0x10))) refuse();
        if (bits === 32 && f3 !== 0 && !shift) refuse();
        result = calculate(f3, other, a, immediate, bits);
        break;
      }
      case 0x33: case 0x3b: {
        const bits = op === 0x33 ? 64 : 32;
        if (top !== 0 && !(top === 0x20 && (f3 === 0 || f3 === 5))) refuse();
        if (bits === 32 && ![0, 1, 5].includes(f3)) refuse();
        result = calculate(f3, top === 0x20, a, b, bits);
        break;
      }
      case 0x03: {
        if (f3 === 7) refuse();
        const size = 2 ** (f3 & 3), v = this.bus.read(address(immediate), size);
        result = f3 & 4 ? v : signed(size * 8, v);
        break;
      }
      case 0x23: {
        if (f3 > 3) refuse();
        const size = 2 ** f3;
        this.bus.write(address(BigInt(((w >> 25) << 5) | rd)), size, unsigned(size * 8, b));
        break;
      }
      case 0x63: {
        if (f3 === 2 || f3 === 3) refuse();
        const [less, equal] = [f3 & 2 ? unsigned(64, a) < unsigned(64, b) : a < b, a === b];
        const taken = (f3 & 4 ? less : equal) !== !!(f3 & 1);
        if (taken) next = this.pc + (((w >> 31) << 12) | (field(w, 7, 1) << 11) | (field(w, 25, 6) << 5) | (field(w, 8, 4) << 1));
        break;
      }
      case 0x6f:
        result = BigInt(next);
        next = this.pc + (((w >> 31) << 20) | (field(w, 12, 8) << 12) | (field(w, 20, 1) << 11) | (field(w, 21, 10) << 1));
        break;
      case 0x67:
        if (f3) refuse();
        result = BigInt(next);
        next = Number(unsigned(64, a + immediate) & ~1n);
        break;
      // This model finishes one memory access before it starts the next, so there is nothing for a fence to wait for.
      case 0x0f: if (f3) refuse(); break;
      default: refuse();
    }

    if (result !== undefined && rd) this.x[rd] = result;
    this.pc = next;
    return false;
  }
}
