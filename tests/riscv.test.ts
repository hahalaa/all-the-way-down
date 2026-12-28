import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { Cpu } from '../src/model/riscv';

/** The official RV64I tests, built by scripts/riscv-tests.mjs. Each checks one instruction many ways and reports the first check that fails. */
const { tests, version } = JSON.parse(gunzipSync(readFileSync(new URL('rv64ui.json.gz', import.meta.url))).toString()) as { version: string; tests: Record<string, string> };
const ORIGIN = 0x80000000;

function run(image: string): number {
  const mem = new Uint8Array(65536);
  mem.set(Buffer.from(image, 'base64'));
  const at = (a: number) => {
    if (a < ORIGIN || a >= ORIGIN + mem.length) throw new Error(`Outside memory: 0x${a.toString(16)}`);
    return a - ORIGIN;
  };
  const cpu = new Cpu({
    fetch: (a) => new DataView(mem.buffer).getInt32(at(a), true),
    read: (a, size) => Array.from({ length: size }, (_, i) => BigInt(mem[at(a + i)]) << BigInt(8 * i)).reduce((x, y) => x | y),
    write: (a, size, v) => {
      for (let i = 0; i < size; i++) mem[at(a + i)] = Number((v >> BigInt(8 * i)) & 255n);
    },
  });
  cpu.pc = ORIGIN;
  for (let i = 0; i < 100_000; i++) if (cpu.step()) return cpu.get('a7') === 93 ? cpu.get('a0') : -1;
  throw new Error('Did not finish');
}

describe(`official RV64I tests, ${version.slice(0, 7)}`, () => {
  // This one is about Zifencei, a separate extension for programs that rewrite their own code.
  const own = Object.keys(tests).filter((name) => name !== 'fence_i');
  it('covers the whole set', () => expect(own.length).toBe(54));
  it.each(own)('%s', (name) => expect(run(tests[name])).toBe(0));
});
