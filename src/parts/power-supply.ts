import type { Part } from './index';

export default {
  name: 'Power supply', group: 'Power and heat', inside: 'case',
  on: 'case', at: [0.62, -0.79, 0.95], size: [1.4, 0.8, 1.5], look: [0.2, 0.05],
  says: 'The power supply turns mains electricity into the low, steady voltages the parts need.',
  also: 'psu power electricity mains',
  talks: ['motherboard', 'graphics-card'],
  claims: ['psu'],
} satisfies Part;
