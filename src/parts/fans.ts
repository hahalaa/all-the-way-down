import type { Part } from './index';

export default {
  name: 'Fans', group: 'Power and heat', inside: 'case',
  on: 'case', at: [3.84, 1.56, 0.84], size: [0.3, 3.7, 1.25], look: [-0.5, 0.1],
  says: 'The fans keep air moving past the parts that get hot.',
  also: 'cooling air airflow',
  claims: ['airflow'],
} satisfies Part;
