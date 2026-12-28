import type { Part } from './index';

export default {
  name: 'Clock crystal', group: 'The base', inside: 'motherboard',
  on: 'case', at: [1.62, 0.72, 0.014], size: [0.05, 0.13, 0.04], pin: [1.62, 0.78, 0.02], look: [-0.45, -0.15],
  says: 'A sliver of quartz inside vibrates at a steady rate, and the computer makes its clocks from it.',
  also: 'quartz oscillator clock timer frequency',
  talks: ['chipset'],
  claims: ['crystal'],
} satisfies Part;
