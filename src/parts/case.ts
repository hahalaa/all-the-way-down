import type { Part } from './index';

export default {
  name: 'Computer', group: 'On the desk', inside: 'desk',
  on: 'case', at: [1.95, 1.12, 0.75], size: [4.3, 4.75, 2.2], look: [0.12, 0.14],
  moves: { door: 1 },
  says: 'The case holds every part in place and guides cool air past them.',
  also: 'tower box pc chassis',
  claims: ['airflow'],
} satisfies Part;
