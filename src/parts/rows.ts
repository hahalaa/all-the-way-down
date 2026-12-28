import type { Part } from './index';

export default {
  name: 'Rows and columns', group: 'Remembering', inside: 'memory-chip',
  on: 'chip', at: [0.013, 0.021, 0.006], size: [0.0106, 0.022, 0.002],
  scene: 'opened',
  says: 'Cells lie in a grid. The chip opens a whole row at once, then picks out the columns it was asked for.',
  also: 'bank grid array wordline bitline',
  holds: 'Your note',
  software: 'Your letter is in one short stretch of one row.',
  claims: ['banks', 'x8'],
} satisfies Part;
