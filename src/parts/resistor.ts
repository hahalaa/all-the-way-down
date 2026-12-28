import type { Part } from './index';

export default {
  name: 'Resistor', group: 'Small parts', inside: 'motherboard',
  on: 'case', at: [1.62, 0.32, 0.003], size: [0.012, 0.02, 0.008], look: [0.3, 0.5],
  says: 'A resistor limits how much current flows.',
  also: 'ohm small part',
  claims: ['resistor'],
} satisfies Part;
