import type { Part } from './index';

export default {
  name: 'Memory chip', group: 'Remembering', inside: 'memory-stick',
  on: 'chip', at: [0, 0, 0.002], size: [0.1, 0.11, 0.012], look: [0.25, 0.2],
  scene: 'stick',
  says: 'Eight chips like this share the work, and each hands over eight bits at a time.',
  also: 'dram chip ic',
  talks: ['memory-controller'],
  holds: 'One byte in sixteen',
  software: 'With two sticks of eight chips, one byte in every sixteen of each program’s memory lands here.',
  claims: ['x8'],
} satisfies Part;
