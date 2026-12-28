import type { Part } from './index';

export default {
  name: 'Copper traces', group: 'The base', inside: 'motherboard',
  on: 'case', at: [1.4, 2.1, 0.002], size: [0.4, 0.56, 0.01], look: [0.2, 0.3],
  moves: { door: 1, cooler: 1 },
  says: 'Thin copper lines carry signals between the parts. The wiggles make every line in a group equally long.',
  also: 'wires tracks pcb lines',
  talks: ['processor', 'memory-stick'],
  claims: ['traces'],
} satisfies Part;
