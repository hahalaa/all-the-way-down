import type { Part } from './index';

export default {
  name: 'Processor socket', group: 'The base', inside: 'motherboard',
  on: 'case', at: [0.98, 2.12, 0.03], size: [0.58, 0.58, 0.08], look: [0.25, 0.3],
  moves: { door: 1, cooler: 1 },
  pin: [1.24, 1.86, 0.06],
  says: 'The socket presses the processor onto more than a thousand contacts, so it can be swapped without soldering.',
  also: 'lga pins contacts',
  talks: ['processor'],
  claims: ['socket'],
} satisfies Part;
