import type { Part } from './index';

export default {
  name: 'Group of small cores', group: 'Drawing', inside: 'graphics-chip',
  on: 'graphics', at: [-0.1375, -0.0357, 0.03], size: [0.025, 0.036, 0.01], look: [0.25, 0.45],
  moves: { door: 1, cooler: 1, graphics: 1 },
  says: 'The cores in a group share the work on one tile. Many of them do the same step at the same time, each for a different pixel.',
  also: 'shader core compute unit simd',
  holds: 'One tile of the picture',
  software: 'One shader, working on one small tile of the picture.',
  watch: 'graphics',
  claims: ['gpu-parallel'],
} satisfies Part;
