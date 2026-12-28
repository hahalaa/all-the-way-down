import type { Part } from './index';

export default {
  name: 'Silicon', group: 'Foundations', inside: 'transistor',
  on: 'switch', at: [0, -2.2, 0], size: [8, 2.5, 8],
  scene: 'transistor',
  says: 'In a silicon crystal every atom is joined to four others in a regular pattern.',
  also: 'crystal atoms lattice semiconductor',
  claims: ['lattice'],
} satisfies Part;
