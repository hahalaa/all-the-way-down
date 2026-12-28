import type { Part } from './index';

export default {
  name: 'Branch predictor', group: 'Thinking', inside: 'core',
  on: 'die', at: [-0.03279, 0.05451, 0.0013], size: [0.01184, 0.00486, 0.0026],
  scene: 'processor',
  says: 'It guesses which way the program will turn, so the core can carry on instead of waiting to find out.',
  also: 'speculation guess if',
  talks: ['fetch-decode'],
  holds: 'Guesses about the program',
  software: 'A record of which way recent decisions in the program went.',
  claims: ['branch'],
} satisfies Part;
