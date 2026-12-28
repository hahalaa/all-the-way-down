import type { Part } from './index';

export default {
  name: 'Chipset', group: 'The base', inside: 'motherboard',
  on: 'case', at: [1.95, 0.57, 0.06], size: [0.52, 0.52, 0.12], look: [0.3, -0.12],
  says: 'The chipset connects slower parts, such as USB and network, to the processor over one shared link.',
  also: 'southbridge hub pch',
  talks: ['processor', 'usb', 'network', 'firmware'],
  holds: 'Orders from drivers',
  software: 'Drivers for USB, sound and storage give it orders and are interrupted when something arrives.',
  claims: ['usb', 'chipset'],
} satisfies Part;
