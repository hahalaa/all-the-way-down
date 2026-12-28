/** From one transistor up to an adder. Every level is built only from the one below it. */

export const SUPPLY = 0.7;
export const THRESHOLD = 0.3;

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

/**
 * The wiring of one bit of an adder, and behind it a loop that keeps the answer. Each NAND gate has the name of the wire it drives
 * and lists the two it reads. The first nine add `a`, `b` and `carry`. The last four hold on to `sum` whenever `store` is 0.
 */
export const CIRCUIT = {
  n1: ['a', 'b'], n2: ['a', 'n1'], n3: ['b', 'n1'], half: ['n2', 'n3'], n5: ['half', 'carry'], n6: ['half', 'n5'], n7: ['carry', 'n5'], sum: ['n6', 'n7'], next: ['n1', 'n5'],
  set: ['sum', 'store'], reset: ['set', 'store'], bit: ['set', 'back'], back: ['reset', 'bit'],
} as const;
export type Gate = keyof typeof CIRCUIT;
export type Wire = Gate | 'a' | 'b' | 'carry' | 'store';
export type Wires = Record<Wire, number>;
export const GATES = Object.keys(CIRCUIT) as Gate[];

/** One gate delay: every gate reads its wires as they were and drives its own. */
export const tick = (w: Wires): Wires => ({ ...w, ...Object.fromEntries(GATES.map((g) => [g, nand(w[CIRCUIT[g][0]], w[CIRCUIT[g][1]])])) });
/** Let the changes run through until nothing moves. */
export function settle(w: Wires): Wires {
  for (let i = 0; i < 40; i++) {
    const next = tick(w);
    if (GATES.every((g) => next[g] === w[g])) return w;
    w = next;
  }
  throw new Error('The circuit never settles');
}
/** The circuit at rest, keeping `bit`. */
export const still = (bit: number): Wires => settle({ a: 0, b: 0, carry: 0, store: 0, n1: 1, n2: 1, n3: 1, half: 0, n5: 1, n6: 1, n7: 1, sum: 0, next: 0, set: 1, reset: 1, bit, back: 1 - bit });

/** Nine NAND gates that add three bits. */
export function fullAdder(a: number, b: number, carry: number): { sum: number; carry: number } {
  const w = settle({ ...still(0), a, b, carry });
  return { sum: w.sum, carry: w.next };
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
