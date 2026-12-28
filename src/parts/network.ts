import type { Part } from './index';

export default {
  name: 'Network and Wi-Fi', group: 'Connecting', inside: 'motherboard',
  on: 'case', at: [0.37, 1.52, 0.03], size: [0.24, 0.5, 0.06], look: [0.3, 0.3],
  moves: { door: 1, cooler: 1, ports: 1 },
  says: 'These chips send and receive data, one over a cable and the other by radio.',
  also: 'ethernet wifi wireless lan internet',
  talks: ['chipset'],
  holds: 'Packets',
  software: 'The network driver hands over messages, which travel in small packets, and is interrupted when new ones arrive.',
  claims: ['network'],
} satisfies Part;
