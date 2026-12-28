import type { Part } from './index';

export default {
  name: 'Solid-state drive', group: 'Remembering', inside: 'motherboard',
  on: 'case', at: [0.72, 0.265, 0.03], size: [0.82, 0.24, 0.05], look: [0.25, 0.1],
  says: 'The solid-state drive keeps your files and programs when the power is off.',
  also: 'ssd nvme m.2 disk storage hard drive',
  talks: ['processor'],
  holds: 'Files and apps',
  software: 'Every program and file you have saved. Opening an app copies it from here into memory.',
  claims: ['drive'],
} satisfies Part;
