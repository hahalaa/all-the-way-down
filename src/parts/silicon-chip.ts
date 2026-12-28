import type { Part } from './index';

export default {
  name: 'Silicon chip', group: 'Thinking', inside: 'lid',
  on: 'die', at: [0, 0, 0.001], size: [0.16, 0.12, 0.008], look: [0.16, 0.58],
  scene: 'die',
  says: 'All of the processor’s billions of transistors are in this one thin piece of silicon.',
  also: 'die wafer chip silicon',
  claims: ['billions', 'flip-chip'],
} satisfies Part;
