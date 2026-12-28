import type { Part } from './index';

export default {
  name: 'Circuit that holds a bit', group: 'Foundations', inside: 'registers',
  on: 'gates', at: [59, 1, 158], size: [98, 4, 62], look: [0.1, 1.05],
  moves: { door: 1, cooler: 1, lid: 1, turn: 1, rise: 1, gates: 1 },
  says: 'Two of these four gates feed each other in a loop, so a bit stays after the input has gone. The other two let a new one in.',
  also: 'latch flip-flop loop memory sram register',
  holds: 'One bit, kept',
  software: 'One bit of a number in a register.',
  watch: 'gates',
  claims: ['latch'],
} satisfies Part;
