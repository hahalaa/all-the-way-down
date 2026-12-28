import type { Part } from './index';

export default {
  name: 'One core', group: 'Thinking', inside: 'silicon-chip',
  on: 'die', at: [-0.0245, 0.0375, 0.002], size: [0.0296, 0.0405, 0.006],
  scene: 'processor',
  says: 'A core is a complete worker that runs one program at a time. This processor has eight.',
  also: 'thread cpu worker',
  talks: ['caches'],
  holds: 'One program, now',
  software: 'One program at a time, until the operating system swaps it for another or it has to wait for something.',
  claims: ['out-of-order', 'scheduler'],
} satisfies Part;
