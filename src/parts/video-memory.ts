import type { Part } from './index';

export default {
  name: 'Video memory', group: 'Drawing', inside: 'graphics-card',
  on: 'graphics', at: [-0.36, 0, 0.02], size: [0.14, 0.46, 0.04], look: [0.3, 0.2],
  moves: { door: 1, cooler: 1, graphics: 1 },
  says: 'The card’s own memory holds the picture being drawn and everything needed to draw it.',
  also: 'vram gddr memory',
  talks: ['graphics-chip'],
  holds: 'The picture on your screen',
  software: 'The picture on your screen, plus the shapes, fonts and images it was made from.',
  watch: 'graphics',
  claims: ['framebuffer', 'vram'],
} satisfies Part;
