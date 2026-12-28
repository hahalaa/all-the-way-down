import type { Part } from './index';

export default {
  name: 'Arithmetic unit', group: 'Thinking', inside: 'core',
  on: 'die', at: [-0.01814, 0.03791, 0.00283], size: [0.01569, 0.01134, 0.00567],
  scene: 'processor',
  says: 'The arithmetic unit adds, subtracts and compares numbers.',
  also: 'alu adder maths',
  talks: ['registers'],
  holds: 'Your letter take away 32',
  software: 'The sum the program has asked for: here, your letter take away 32.',
  claims: ['alu'],
} satisfies Part;
