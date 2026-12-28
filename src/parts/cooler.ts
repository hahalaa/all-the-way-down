import type { Part } from './index';

export default {
  name: 'Processor cooler', group: 'Power and heat', inside: 'case',
  on: 'case', at: [1.05, 2.12, 0.82], size: [0.85, 1.26, 1.5], look: [0.3, 0.15],
  moves: { door: 1, cooler: 0 },
  says: 'The cooler carries heat from the processor into its thin metal fins, and a fan blows it away.',
  also: 'heatsink fan cooling heat',
  talks: ['processor'],
  claims: ['cooling'],
} satisfies Part;
