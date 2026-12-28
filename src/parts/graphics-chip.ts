import type { Part } from './index';

export default {
  name: 'Graphics chip', group: 'Drawing', inside: 'graphics-card',
  on: 'graphics', at: [0, 0, 0.03], size: [0.32, 0.27, 0.03], look: [0.2, 0.25],
  moves: { door: 1, cooler: 1, graphics: 1 },
  says: 'This chip gives most of its area to thousands of small cores that all calculate at once.',
  also: 'gpu die',
  talks: ['video-memory'],
  holds: 'Thousands of shaders at once',
  software: 'Shaders, thousands of copies of them at the same moment.',
  watch: 'graphics',
  claims: ['gpu-cores', 'gpu-parallel'],
} satisfies Part;
