import type { Part } from './index';

export default {
  name: 'Capacitor', group: 'Small parts', inside: 'motherboard',
  on: 'case', at: [1.62, 0.35, 0.005], size: [0.012, 0.02, 0.01], look: [0.3, 0.5],
  says: 'A capacitor stores a little charge and gives it back when the voltage dips.',
  also: 'farad small part',
  claims: ['capacitor'],
} satisfies Part;
