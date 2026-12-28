import type { Part } from './index';

export default {
  name: 'Drive controller', group: 'Remembering', inside: 'ssd',
  on: 'case', at: [0.5, 0.265, 0.037], size: [0.13, 0.13, 0.02], look: [0.25, 0.4],
  says: 'The controller decides where each piece of data goes and spreads the wear over all the cells.',
  also: 'ssd controller wear levelling',
  talks: ['flash-chip'],
  holds: 'The map of the drive',
  software: 'Its own firmware, which keeps a map from the addresses the operating system uses to the places it chose.',
  claims: ['ssd-controller'],
} satisfies Part;
