import type { Part } from './index';

export default {
  name: 'Adder', group: 'Foundations', inside: 'arithmetic',
  on: 'gates', at: [66, 1, 38], size: [150, 4, 138], look: [0.1, 1.05],
  moves: { door: 1, cooler: 1, lid: 1, turn: 1, rise: 1, gates: 1 },
  says: 'Nine gates that add three bits. A row of adders, one for each column, adds whole numbers.',
  also: 'full adder sum carry add arithmetic',
  talks: ['registers'],
  holds: 'One column of a sum',
  software: 'One column of a sum, worked out the way you would on paper, with a carry to the next column.',
  watch: 'gates',
  claims: ['nand', 'carry'],
} satisfies Part;
