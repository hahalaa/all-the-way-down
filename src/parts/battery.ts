import type { Part } from './index';

export default {
  name: 'Coin battery', group: 'The base', inside: 'motherboard',
  on: 'case', at: [1.3, 0.25, 0.03], size: [0.24, 0.24, 0.07], look: [0.3, 0.35],
  says: 'The battery keeps the date and time going while the computer is unplugged.',
  also: 'cmos cr2032 rtc clock cell',
  talks: ['chipset'],
  holds: 'The date and time',
  software: 'The operating system asks this clock for the date and time when it starts.',
  claims: ['battery'],
} satisfies Part;
