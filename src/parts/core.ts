import type { Part } from './index';

export default {
  name: 'One core', group: 'Thinking', inside: 'silicon-chip',
  on: 'die', at: [-0.0245, 0.0375, 0.002], size: [0.0296, 0.0405, 0.006],
  scene: 'processor',
  says: 'A core is a complete worker that runs one program at a time, or two on many processors. This processor has eight.',
  also: 'thread cpu worker',
  talks: ['caches'],
  holds: 'One program, now',
  software: 'The program whose turn it is, until it has to wait for something or the operating system swaps it for another.',
  claims: ['out-of-order', 'scheduler'],
} satisfies Part;
