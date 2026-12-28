import type { Part } from './index';

export default {
  name: 'Diode', group: 'Small parts', inside: 'motherboard',
  on: 'case', at: [2.2, 2.62, 0.012], size: [0.07, 0.04, 0.03], look: [0.3, 0.4],
  says: 'A diode lets current flow easily in one direction and almost none in the other.',
  also: 'rectifier small part',
  claims: ['diode'],
} satisfies Part;
