import type { Part } from './index';

export default {
  name: 'Heat pipes', group: 'Power and heat', inside: 'cooler',
  on: 'case', at: [0.98, 1.73, 1.53], size: [0.45, 0.22, 0.1], look: [0.25, -0.1],
  moves: { door: 1, cooler: 0 },
  says: 'A little liquid inside each pipe boils at the hot end and becomes liquid again at the cool end, taking the heat along. The ends of the pipes stick out of the last fin, where you can see them.',
  also: 'copper pipes vapour cooling',
  talks: ['cooler'],
  claims: ['heat-pipe'],
} satisfies Part;
