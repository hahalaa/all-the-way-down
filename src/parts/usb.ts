import type { Part } from './index';

export default {
  name: 'USB sockets', group: 'Connecting', inside: 'motherboard',
  on: 'case', at: [-0.02, 2.46, 0.12], size: [0.3, 0.82, 0.18], look: [-1.8, 0.15],
  moves: { door: 1, cooler: 1, ports: 1 },
  says: 'USB sockets carry both data and power to the things you plug in.',
  also: 'usb ports plug',
  talks: ['chipset', 'keyboard'],
  holds: 'Questions to each device',
  software: 'The USB driver asks each device whether it has news, many times a second.',
  claims: ['usb', 'usb-power'],
} satisfies Part;
