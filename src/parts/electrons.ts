import type { Part } from './index';

export default {
  name: 'Electrons', group: 'Foundations', inside: 'transistor',
  on: 'switch', at: [0, 0.4, 0], size: [7, 1, 3],
  scene: 'transistor',
  says: 'Electrons are the tiny charges that move when current flows.',
  also: 'charge current atoms',
  claims: ['drift'],
} satisfies Part;
