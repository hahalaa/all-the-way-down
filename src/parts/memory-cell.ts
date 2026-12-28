import type { Part } from './index';

export default {
  name: 'One memory cell', group: 'Remembering', inside: 'rows',
  on: 'cells', at: [0, 6, 0], size: [34, 16, 8],
  scene: 'cells',
  says: 'One cell holds one bit: usually a full capacitor for a 1 and an empty one for a 0.',
  also: 'capacitor bit dram cell',
  holds: 'Your letter',
  software: 'These eight hold the letter you pressed.',
  claims: ['dram-cell', 'tall', 'refresh'],
} satisfies Part;
