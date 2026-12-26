/** From one transistor up to an adder. Every level is built only from the one below it. */

export const SUPPLY = 0.7;
const THRESHOLD = 0.3;

/**
 * How strongly one transistor conducts, from 0 to 1, for a voltage on its gate.
 * A textbook curve (the EKV form) at room temperature: exponential below the threshold, roughly square above it.
 */
export function conduction(gate: number): number {
  const curve = (v: number) => Math.log1p(Math.exp((v - THRESHOLD) / (2 * 1.2 * 0.0259))) ** 2;
  return curve(gate) / curve(SUPPLY);
}

const conducts = (gate: number) => conduction(gate) > 0.1;
const volts = (bit: number) => (bit ? SUPPLY : 0);

/** Four transistors: two in a row that can pull the output low, two side by side that can pull it high. */
export function nand(a: number, b: number): number {
  const low = conducts(volts(a)) && conducts(volts(b));
  const high = conducts(SUPPLY - volts(a)) || conducts(SUPPLY - volts(b));
  if (low === high) throw new Error('The gate is fighting itself');
  return high ? 1 : 0;
}

/** Nine NAND gates that add three bits. */
export function fullAdder(a: number, b: number, carry: number): { sum: number; carry: number } {
  const n1 = nand(a, b);
  const half = nand(nand(a, n1), nand(b, n1));
  const n5 = nand(half, carry);
  return { sum: nand(nand(half, n5), nand(carry, n5)), carry: nand(n1, n5) };
}

/** Adders in a chain, lowest bit first. Returns what every bit position saw, so the scene can show it. */
export function addBits(a: number, b: number, width = 8) {
  const columns: { a: number; b: number; carryIn: number; sum: number; carryOut: number }[] = [];
  let carry = 0;
  for (let i = 0; i < width; i++) {
    const p = (a >> i) & 1, q = (b >> i) & 1;
    const r = fullAdder(p, q, carry);
    columns.push({ a: p, b: q, carryIn: carry, sum: r.sum, carryOut: r.carry });
    carry = r.carry;
  }
  return { value: columns.reduce((v, c, i) => v | (c.sum << i), 0), columns };
}
