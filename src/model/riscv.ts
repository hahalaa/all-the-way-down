/**
 * The part of the RV64I instruction set that the notes app uses: an assembler that produces the
 * real encodings, and a processor that decodes and runs them. Anything else is refused, never guessed.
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

export type Word = { at: number; word: number; text: string; line: number };

/** Assemble source text. `@n` on its own marks which line of the app's code the next instructions came from. */
export function assemble(source: string, base: number): Word[] {
  const labels = new Map<string, number>();
  const rows: { at: number; text: string; line: number }[] = [];
  let line = 0, at = base;
  for (const raw of source.split('\n')) {
    const text = raw.trim();
    if (!text) continue;
    if (text.startsWith('@')) line = Number(text.slice(1));
    else if (text.endsWith(':')) labels.set(text.slice(0, -1), at);
    else {
      rows.push({ at, text, line });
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

type Bus = {
  fetch(at: number): number;
  read8(at: number): number;
  write8(at: number, v: number): void;
  read64(at: number): bigint;
  write64(at: number, v: bigint): void;
};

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
    const op = w & 0x7f, rd = field(w, 7, 5), f3 = field(w, 12, 3), rs1 = field(w, 15, 5), rs2 = field(w, 20, 5);
    const a = this.x[rs1], b = this.x[rs2];
    const immI = w >> 20;
    const address = (imm: number) => Number(BigInt.asUintN(64, a + BigInt(imm)));
    let next = this.pc + 4;
    let result: bigint | undefined;
    const refuse = (): never => {
      throw new Error(`Instruction not supported: 0x${(w >>> 0).toString(16)}`);
    };

    if (w === 0x73) {
      this.pc = next;
      return true;
    } else if (op === 0x13 && f3 === 0) result = a + BigInt(immI);
    else if (op === 0x13 && f3 === 1 && w >>> 26 === 0) result = a << BigInt(field(w, 20, 6));
    else if (op === 0x33 && f3 === 0 && w >>> 25 === 0) result = a + b;
    else if (op === 0x03 && f3 === 4) result = BigInt(this.bus.read8(address(immI)));
    else if (op === 0x03 && f3 === 3) result = this.bus.read64(address(immI));
    else if (op === 0x67 && f3 === 0) {
      result = BigInt(next);
      next = address(immI) & ~1;
    } else if (op === 0x23 && (f3 === 0 || f3 === 3)) {
      const to = address(((w >> 25) << 5) | rd);
      if (f3 === 0) this.bus.write8(to, Number(b & 0xffn));
      else this.bus.write64(to, b);
    } else if (op === 0x63) {
      const d = ((w >> 31) << 12) | (field(w, 7, 1) << 11) | (field(w, 25, 6) << 5) | (field(w, 8, 4) << 1);
      const taken = f3 === 0 ? a === b : f3 === 1 ? a !== b : f3 === 4 ? a < b : f3 === 5 ? a >= b : refuse();
      if (taken) next = this.pc + d;
    } else if (op === 0x6f) {
      result = BigInt(next);
      next = this.pc + (((w >> 31) << 20) | (field(w, 12, 8) << 12) | (field(w, 20, 1) << 11) | (field(w, 21, 10) << 1));
    } else refuse();

    if (result !== undefined && rd) this.x[rd] = result;
    this.pc = next;
    return false;
  }
}
