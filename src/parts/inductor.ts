import type { Part } from './index';

export default {
  name: 'Inductor', group: 'Small parts', inside: 'motherboard',
  on: 'case', at: [0.6, 2.115, 0.04], size: [0.11, 0.1, 0.09], look: [0.5, 0.3],
  moves: { door: 1, cooler: 1 },
  says: 'An inductor is a coil that opposes changes in current. With capacitors beside it, it smooths the supply.',
  also: 'coil choke small part',
  talks: ['regulators'],
  claims: ['inductor'],
} satisfies Part;
