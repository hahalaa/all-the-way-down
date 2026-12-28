import type { Part } from './index';

export default {
  name: 'Caches', group: 'Thinking', inside: 'silicon-chip',
  on: 'die', at: [-0.0091, 0, 0.001], size: [0.122, 0.031, 0.003], look: [0.16, 0.58],
  scene: 'die',
  says: 'Caches keep copies of recently used memory close by, because the memory sticks take far longer to reach.',
  also: 'l1 l2 l3 cache memory fast',
  talks: ['core', 'memory-controller'],
  holds: 'Copies of recent memory',
  software: 'Copies of whatever the running programs touched last: their code, the values they are working on, and your note.',
  claims: ['cache'],
} satisfies Part;
