import type { Part } from './index';

export default {
  name: 'Mouse', group: 'On the desk', inside: 'desk',
  on: 'desk', at: [1.35, 0.12, 1.85], size: [0.7, 0.3, 1.2], look: [0.35, 0.5],
  says: 'A tiny camera underneath photographs the desk more than a thousand times a second while you move, to work out which way you went.',
  also: 'pointer cursor input',
  talks: ['usb'],
  holds: 'Movements',
  software: 'The mouse driver adds up the small movements. The operating system draws the pointer in its new place.',
  claims: ['mouse'],
} satisfies Part;
