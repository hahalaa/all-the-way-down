/** Anything that can load and store 64-bit words, such as a program's address space. */
type Words = { read64(at: number): bigint; write64(at: number, v: bigint): void };

export type Block = { at: number; size: number; used: boolean };

/**
 * A small first-fit allocator. Its bookkeeping lives in the program's own memory:
 * each block starts with a 16-byte header holding its size and whether it is in use.
 */
export class Heap {
  static readonly HEADER = 16;
  constructor(private mem: Words, readonly base: number, readonly size: number) {
    this.put(base, size - Heap.HEADER, false);
  }

  private put(header: number, size: number, used: boolean): void {
    this.mem.write64(header, BigInt(size));
    this.mem.write64(header + 8, used ? 1n : 0n);
  }

  /** Every block in address order, read back from memory. `at` is the address the program is given. */
  blocks(): Block[] {
    const out: Block[] = [];
    for (let h = this.base; h < this.base + this.size; ) {
      const size = Number(this.mem.read64(h));
      out.push({ at: h + Heap.HEADER, size, used: this.mem.read64(h + 8) === 1n });
      h += Heap.HEADER + size;
    }
    return out;
  }

  /** Returns the new block's address, or 0 if no gap is big enough, plus the gaps that were too small on the way. */
  allocate(wanted: number): { at: number; passed: Block[] } {
    const size = Math.max(16, Math.ceil(wanted / 16) * 16);
    const passed: Block[] = [];
    for (const b of this.blocks()) {
      if (b.used) continue;
      if (b.size < size) {
        passed.push(b);
        continue;
      }
      const spare = b.size - size;
      const split = spare >= Heap.HEADER + 16;
      this.put(b.at - Heap.HEADER, split ? size : b.size, true);
      if (split) this.put(b.at + size, spare - Heap.HEADER, false);
      return { at: b.at, passed };
    }
    return { at: 0, passed };
  }

  /** Marks a block free and joins it to free neighbours. The bytes inside are left as they were. */
  free(at: number): void {
    const blocks = this.blocks();
    const i = blocks.findIndex((b) => b.at === at);
    if (i < 0 || !blocks[i].used) throw new Error('Not a block that is in use');
    let first = i, last = i;
    if (blocks[i - 1] && !blocks[i - 1].used) first--;
    if (blocks[i + 1] && !blocks[i + 1].used) last++;
    const end = blocks[last].at + blocks[last].size;
    this.put(blocks[first].at - Heap.HEADER, end - blocks[first].at, false);
  }
}
