import type { Part } from './index';

export default {
  name: 'Display output', group: 'Drawing', inside: 'graphics-card',
  on: 'graphics', at: [-1.1, -0.16, 0.06], size: [0.24, 0.75, 0.14], look: [0.35, 0.15],
  moves: { door: 1, cooler: 1, graphics: 1 },
  says: 'The finished picture leaves here for the monitor, many times a second.',
  also: 'hdmi displayport socket video cable',
  claims: ['framebuffer', 'refresh-rate'],
} satisfies Part;
