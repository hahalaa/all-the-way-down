import type { Part } from './index';

export default {
  name: 'Memory controller', group: 'Thinking', inside: 'silicon-chip',
  on: 'die', at: [-0.0746, 0, 0.001], size: [0.0074, 0.114, 0.003], look: [0.16, 0.58],
  scene: 'die',
  says: 'It turns an address into a chip, a row and a column on the memory sticks, and fetches the data from there.',
  also: 'imc ram dram',
  talks: ['memory-stick', 'caches'],
  holds: 'Addresses on their way to memory',
  software: 'No program sees it. It serves whatever address the cores ask for.',
  claims: ['interleave'],
} satisfies Part;
