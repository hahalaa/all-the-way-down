import type { Part } from './index';

export default {
  name: 'Flash chip', group: 'Remembering', inside: 'ssd',
  on: 'case', at: [0.74, 0.265, 0.037], size: [0.14, 0.18, 0.02], pin: [0.74, 0.35, 0.047], look: [0.25, 0.4],
  says: 'A flash chip stacks its memory cells in more than a hundred layers, one on top of another.',
  also: 'nand flash storage',
  talks: ['ssd-controller'],
  holds: 'Pieces of your files',
  software: 'Pieces of your files, scattered wherever the controller put them.',
  claims: ['flash-layers'],
} satisfies Part;
