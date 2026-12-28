import type { Part } from './index';

export default {
  name: 'Speakers', group: 'On the desk', inside: 'desk',
  on: 'desk', at: [-1.35, 0.48, -1.1], size: [5.1, 1, 0.8], look: [0.1, 0.12],
  pin: [0.95, 0.6, -0.9],
  says: 'A magnet and a coil push each cone back and forth, and the pressure waves this makes in the air are sound.',
  also: 'sound audio music',
  talks: ['motherboard'],
  holds: 'Sound as numbers',
  software: 'An app fills a small piece of memory with numbers, one for each moment of sound. The audio driver hands them to the sound chip.',
  claims: ['speaker'],
} satisfies Part;
