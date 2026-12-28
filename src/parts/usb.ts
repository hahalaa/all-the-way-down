import type { Part } from './index';

export default {
  name: 'USB sockets', group: 'Connecting', inside: 'motherboard',
  on: 'case', at: [-0.02, 2.46, 0.12], size: [0.3, 0.82, 0.18], look: [-1.8, 0.15],
  moves: { door: 1, cooler: 1, ports: 1 },
  says: 'USB sockets carry both data and power to the things you plug in.',
  also: 'usb ports plug',
  talks: ['chipset', 'keyboard'],
  holds: 'Messages to and from devices',
  software: 'The messages your devices send and receive. When you plug one in, the USB driver asks what it is.',
  claims: ['usb', 'usb-plug', 'usb-power'],
} satisfies Part;
