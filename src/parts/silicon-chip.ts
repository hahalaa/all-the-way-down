import type { Part } from './index';

export default {
  name: 'Silicon chip', group: 'Thinking', inside: 'lid',
  on: 'die', at: [0, 0, 0.001], size: [0.16, 0.12, 0.008], look: [0.16, 0.58],
  scene: 'die',
  says: 'This processor’s billions of transistors are all in one thin piece of silicon. Some processors have several.',
  also: 'die wafer chip silicon',
  claims: ['billions', 'flip-chip'],
} satisfies Part;
