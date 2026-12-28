import type { Part } from './index';

export default {
  name: 'Fetch and decode', group: 'Thinking', inside: 'core',
  on: 'die', at: [-0.0245, 0.04823, 0.0014], size: [0.0284, 0.0069, 0.0034],
  scene: 'processor',
  says: 'These two blocks collect the next instructions and work out what each one asks for.',
  also: 'instruction frontend',
  talks: ['caches', 'branch-predictor'],
  holds: 'The instructions being read',
  software: 'The program’s own instructions, just read from memory.',
  claims: ['out-of-order', 'riscv'],
} satisfies Part;
