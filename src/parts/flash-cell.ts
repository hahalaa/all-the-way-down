import type { Part } from './index';

export default {
  name: 'Flash cell', group: 'Remembering', inside: 'flash-chip',
  on: 'flash', at: [0, 4.6, -2], size: [11, 4.6, 6], pin: [0, 4.6, 0.2],
  scene: 'flash',
  says: 'A flash cell traps electrons inside an insulator, where they stay when the power is off.',
  also: 'floating gate charge trap nand',
  holds: 'A few bits of a file',
  software: 'A few bits of one of your files. They stay until the drive erases this cell, together with many thousands around it.',
  claims: ['flash-cell', 'flash-erase'],
} satisfies Part;
