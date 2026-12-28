import type { Part } from './index';

export default {
  name: 'Electrons', group: 'Foundations', inside: 'transistor',
  on: 'atoms', at: [0, -0.2, 0], size: [5.6, 0.6, 5.6],
  scene: 'atoms',
  says: 'Electrons are the tiny charges that move when current flows.',
  also: 'charge current atoms',
  watch: 'atoms',
  claims: ['drift'],
} satisfies Part;
