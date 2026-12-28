import type { Part } from './index';

export default {
  name: 'Processor lid', group: 'Thinking', inside: 'processor',
  on: 'case', at: [0.98, 2.12, 0.07], size: [0.36, 0.36, 0.04], look: [0.35, 0.5],
  moves: { door: 1, cooler: 1 },
  says: 'The metal lid protects the chip and spreads its heat to the cooler.',
  also: 'heat spreader ihs cap',
  talks: ['cooler'],
  claims: ['flip-chip'],
} satisfies Part;
