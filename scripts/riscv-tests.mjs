/**
 * Builds the official RV64I tests into tests/rv64ui.json.gz, which `npm test` runs. Only needed to move to a newer version of them.
 * Needs a copy of github.com/riscv-software-src/riscv-tests and the Zig compiler, which includes a RISC-V assembler:
 *   node scripts/riscv-tests.mjs <path to riscv-tests> <path to zig>
 * The tests are unchanged. Only the few lines around them that start a test and report its result are ours, as its README asks of each new platform.
 */
import { execFile, execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';

const [from, zig] = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), 'rv64ui-')), ORIGIN = 0x80000000;
writeFileSync(join(dir, 'riscv_test.h'), `
#define TESTNUM gp
#define RVTEST_RV64U
#define RVTEST_CODE_BEGIN .section .text.init; .globl _start; _start: li TESTNUM, 0;
#define RVTEST_CODE_END
#define RVTEST_PASS li a0, 0; li a7, 93; ecall;
#define RVTEST_FAIL mv a0, TESTNUM; li a7, 93; ecall;
#define RVTEST_DATA_BEGIN
#define RVTEST_DATA_END
`);
writeFileSync(join(dir, 'link.ld'), `ENTRY(_start) SECTIONS { . = ${ORIGIN}; .text : { *(.text.init) *(.text*) } . = ALIGN(64); .data : { *(.data*) *(.bss*) } /DISCARD/ : { *(.riscv.attributes) *(.comment) *(.eh_frame*) } }`);

/** The loaded part of the program, as one run of bytes. */
function image(file) {
  const elf = readFileSync(file), parts = Array.from({ length: elf.readUInt16LE(56) }, (_, i) => Number(elf.readBigUInt64LE(32)) + i * 56).filter((p) => elf.readUInt32LE(p) === 1);
  const all = parts.map((p) => ({ at: Number(elf.readBigUInt64LE(p + 16)) - ORIGIN, from: Number(elf.readBigUInt64LE(p + 8)), size: Number(elf.readBigUInt64LE(p + 32)) })).filter((p) => p.size);
  const out = Buffer.alloc(Math.max(...all.map((p) => p.at + p.size)));
  for (const p of all) elf.copy(out, p.at, p.from, p.from + p.size);
  return out;
}
const names = readdirSync(join(from, 'isa/rv64ui')).filter((f) => f.endsWith('.S')).map((f) => f.slice(0, -2));
const tests = Object.fromEntries(await Promise.all(names.map(async (name) => {
  const out = join(dir, name);
  await promisify(execFile)(zig, ['cc', '-target', 'riscv64-freestanding-none', '-mcpu=generic_rv64+zifencei', '-mabi=lp64', '-mno-relax', '-nostdlib', '-static', '-T', join(dir, 'link.ld'), '-I', dir, '-I', join(from, 'isa/macros/scalar'), join(from, `isa/rv64ui/${name}.S`), '-o', out]);
  return [name, image(out).toString('base64')];
})));
const version = execFileSync('git', ['-C', from, 'rev-parse', 'HEAD']).toString().trim();
writeFileSync('tests/rv64ui.json.gz', gzipSync(JSON.stringify({ version, licence: readFileSync(join(from, 'LICENSE'), 'utf8'), tests }), { level: 9 }));
console.log(`${names.length} tests from ${version}`);
