import type { Part } from './index';

export default {
  name: 'Firmware chip', group: 'The base', inside: 'motherboard',
  on: 'case', at: [1.6, 0.19, 0.01], size: [0.07, 0.07, 0.03], pin: [1.6, 0.222, 0.025], look: [0.3, 0.35],
  says: 'This chip keeps the first program the processor runs when the computer is switched on.',
  also: 'bios uefi rom boot flash',
  talks: ['chipset'],
  holds: 'The first program to run',
  software: 'The firmware: it wakes and checks the parts, then finds the operating system on the drive and starts it.',
  claims: ['firmware'],
} satisfies Part;
