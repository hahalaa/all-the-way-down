import type { Part } from './index';

export default {
  name: 'Monitor', group: 'On the desk', inside: 'desk',
  on: 'desk', at: [-1.35, 2.72, -1.55], size: [6.1, 3.5, 0.4], look: [0.05, 0.05],
  pin: [0.9, 1.35, -1.4],
  says: 'The monitor turns the picture it is sent into light: millions of dots, each with its own colour.',
  also: 'screen display panel lcd oled',
  talks: ['graphics-card'],
  holds: 'Every window, joined up',
  software: 'The windows of every program you can see, already joined into one picture.',
  claims: ['panel', 'subpixel'],
} satisfies Part;
