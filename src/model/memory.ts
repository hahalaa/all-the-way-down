/**
 * Physical memory, the page table that hides it, and the chips that hold it.
 * Addresses are plain numbers: everything here stays below 2^39.
 */

export const PAGE = 4096;

/** Two 16 GB sticks. Pages are only created when something touches them. */
export class PhysicalMemory {
  static readonly SIZE = 2 ** 35;
  private pages = new Map<number, Uint8Array>();

  private page(pa: number): Uint8Array {
    if (pa < 0 || pa >= PhysicalMemory.SIZE) throw new Error(`No memory at 0x${pa.toString(16)}`);
    const n = Math.floor(pa / PAGE);
    let p = this.pages.get(n);
    if (!p) this.pages.set(n, (p = new Uint8Array(PAGE)));
    return p;
  }
  read8(pa: number): number {
    return this.page(pa)[pa % PAGE];
  }
  write8(pa: number, v: number): void {
    this.page(pa)[pa % PAGE] = v;
  }
  read64(pa: number): bigint {
    let v = 0n;
    for (let i = 7; i >= 0; i--) v = (v << 8n) | BigInt(this.read8(pa + i));
    return v;
  }
  write64(pa: number, v: bigint): void {
    for (let i = 0; i < 8; i++) this.write8(pa + i, Number((v >> BigInt(8 * i)) & 0xffn));
  }
}

/** Hands out page frames in a scattered but repeatable order, as a machine that has been running for a while would. */
export class FrameAllocator {
  private used = new Set<number>();
  private seed = 0x2f6e2b1;
  take(): number {
    for (;;) {
      this.seed = (Math.imul(this.seed, 1103515245) + 12345) >>> 0;
      const frame = Math.floor((this.seed / 2 ** 32) * (PhysicalMemory.SIZE / PAGE));
      if (!this.used.has(frame)) {
        this.used.add(frame);
        return frame * PAGE;
      }
    }
  }
}

export const R = 2, W = 4, X = 8;
const V = 1, U = 16, A = 64, D = 128;

export type Walk = { level: number; index: number; entryAt: number; entry: bigint }[];

/** One program's private view of memory: a real three-level Sv39 page table, itself stored in physical memory. */
export class AddressSpace {
  readonly root: number;
  constructor(readonly mem: PhysicalMemory, private frames: FrameAllocator) {
    this.root = frames.take();
  }

  private static index(va: number, level: number): number {
    return Math.floor(va / (PAGE * 512 ** level)) % 512;
  }

  /** Give the page holding `va` a physical home. */
  map(va: number, flags: number): void {
    let table = this.root;
    for (let level = 2; level > 0; level--) {
      const at = table + AddressSpace.index(va, level) * 8;
      let pte = this.mem.read64(at);
      if (!(pte & 1n)) {
        pte = (BigInt(this.frames.take() / PAGE) << 10n) | BigInt(V);
        this.mem.write64(at, pte);
      }
      table = Number(pte >> 10n) * PAGE;
    }
    const at = table + AddressSpace.index(va, 0) * 8;
    if (this.mem.read64(at) & 1n) throw new Error('Page already mapped');
    this.mem.write64(at, (BigInt(this.frames.take() / PAGE) << 10n) | BigInt(flags | V | U | A | D));
  }

  /** Follow the page table exactly as the processor does. Throws on a page fault. */
  translate(va: number, need = R): { pa: number; walk: Walk } {
    if (va < 0 || va >= 2 ** 38) throw new Error(`Page fault at 0x${va.toString(16)}`);
    const walk: Walk = [];
    let table = this.root;
    for (let level = 2; level >= 0; level--) {
      const index = AddressSpace.index(va, level);
      const entryAt = table + index * 8;
      const entry = this.mem.read64(entryAt);
      walk.push({ level, index, entryAt, entry });
      if (!(entry & 1n)) break;
      const next = Number(entry >> 10n) * PAGE;
      if (Number(entry & 14n)) {
        if ((Number(entry & 14n) & need) !== need) break;
        return { pa: next + (va % PAGE), walk };
      }
      table = next;
    }
    throw new Error(`Page fault at 0x${va.toString(16)}`);
  }

  read8(va: number): number {
    return this.mem.read8(this.translate(va).pa);
  }
  write8(va: number, v: number): void {
    this.mem.write8(this.translate(va, W).pa, v);
  }
  read64(va: number): bigint {
    if (va % 8) throw new Error('Misaligned read');
    return this.mem.read64(this.translate(va).pa);
  }
  write64(va: number, v: bigint): void {
    if (va % 8) throw new Error('Misaligned write');
    this.mem.write64(this.translate(va, W).pa, v);
  }
}

/** Where one byte physically lives. */
export type Home = {
  stick: number; half: number; chip: number; bankGroup: number; bank: number; row: number; column: number;
};

/**
 * A plain version of how a memory controller spreads addresses over two DDR5 sticks,
 * each with eight 16 Gb chips that pass 8 bits at a time. Real controllers scramble these bits further.
 *
 * | 34..19 row | 18..17 bank | 16..14 group | 13..8 column high | 7 half | 6 stick | 5..2 column low | 1..0 chip |
 */
export function home(pa: number): Home {
  const bits = (from: number, n: number) => Math.floor(pa / 2 ** from) % 2 ** n;
  const half = bits(7, 1);
  return {
    stick: bits(6, 1),
    half,
    chip: half * 4 + bits(0, 2),
    bankGroup: bits(14, 3),
    bank: bits(17, 2),
    row: bits(19, 16),
    column: bits(8, 6) * 16 + bits(2, 4),
  };
}

export function addressOf(h: Home): number {
  return (
    h.row * 2 ** 19 + h.bank * 2 ** 17 + h.bankGroup * 2 ** 14 + (h.column >> 4) * 2 ** 8 +
    h.half * 2 ** 7 + h.stick * 2 ** 6 + (h.column % 16) * 4 + (h.chip % 4)
  );
}
