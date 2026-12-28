import type { Part } from './index';

export default {
  name: 'Graphics card', group: 'Drawing', inside: 'motherboard',
  on: 'case', at: [1.36, 1.0, 0.72], size: [2.78, 0.56, 1.36], look: [0.2, -0.12],
  says: 'The graphics card works out the colour of every pixel on the screen, many times a second.',
  also: 'gpu video card',
  talks: ['processor', 'monitor', 'memory-stick'],
  holds: 'Shaders',
  software: 'Small programs called shaders, written by the makers of games and apps. The same shader runs for thousands of pixels at once.',
  watch: 'graphics',
  more: {
    looks: 'The longest part in the case: a board under a cooler with three fans. Its sockets for the monitor stick out at the back.',
    talk: 'The processor sends it lists of things to draw, through the long slot. It keeps the finished picture in its own memory and sends it to the monitor down a cable.',
    missing: 'Many processors have a small graphics chip of their own, so there would still be a picture if the monitor were plugged into the board instead. Big games would crawl.',
    works: {
      simple: 'It has thousands of simple cores, and each works out a few pixels. Together they paint the whole screen.',
      curious: 'The processor has a few powerful cores that each do something different. The graphics card has thousands of simple ones that do the same thing to different data. Colouring a picture suits that well, because one pixel seldom has to wait for another.',
      expert: 'Cores work in groups that run one instruction on many pixels in step. Many chips cut the picture into small tiles and share them out among the groups. Results collect in a frame buffer in video memory, and the display hardware reads it out line by line. This card and its chip are typical layouts and copy no product.',
    },
  },
  claims: ['gpu-cores', 'framebuffer', 'gpu-parallel', 'gpu-tiles', 'vram', 'refresh-rate', 'integrated-gpu'],
} satisfies Part;
