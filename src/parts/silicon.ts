import type { Part } from './index';

export default {
  name: 'Silicon', group: 'Foundations', inside: 'transistor',
  on: 'atoms', at: [0, -1.6, 0], size: [5.6, 2, 5.6],
  scene: 'atoms',
  says: 'In a silicon crystal every atom is joined to four others in a regular pattern.',
  also: 'crystal atoms lattice semiconductor',
  watch: 'atoms',
  claims: ['lattice'],
} satisfies Part;
