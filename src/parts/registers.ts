import type { Part } from './index';

export default {
  name: 'Registers', group: 'Thinking', inside: 'core',
  on: 'die', at: [-0.03279, 0.03791, 0.0022], size: [0.01184, 0.01134, 0.00441],
  scene: 'processor',
  says: 'Registers hold the few numbers the core is working on right now.',
  also: 'register file',
  talks: ['arithmetic'],
  holds: 'The numbers in use now',
  software: 'The numbers the running program is using at this moment, such as your letter and the address of the note.',
  claims: ['registers'],
} satisfies Part;
