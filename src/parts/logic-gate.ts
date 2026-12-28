import type { Part } from './index';

export default {
  name: 'Logic gate', group: 'Foundations', inside: 'adder',
  on: 'gates', at: [4.9, 1, -3.6], size: [28, 4, 19], look: [0.1, 0.95],
  moves: { door: 1, cooler: 1, lid: 1, turn: 1, rise: 1, gates: 1 },
  says: 'Four switches that answer a tiny question about two bits. This kind, called NAND, answers 0 only when both bits are 1.',
  also: 'nand and or not boolean logic',
  holds: 'One yes or no',
  software: 'Every “if” in a program ends up as gates like this one saying yes or no.',
  watch: 'gates',
  claims: ['nand'],
} satisfies Part;
