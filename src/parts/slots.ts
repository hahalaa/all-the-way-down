import type { Part } from './index';

export default {
  name: 'Slots and connectors', group: 'The base', inside: 'motherboard',
  on: 'case', at: [0.995, 0.44, 0.06], size: [0.92, 0.1, 0.13], look: [0.3, -0.02],
  says: 'Slots let you add or swap a card by hand, and the gold contacts inside carry its power and data.',
  also: 'pci express pcie connector header expansion',
  talks: ['graphics-card'],
  claims: ['slots'],
} satisfies Part;
