import type { Part } from './index';

export default {
  name: 'Voltage regulators', group: 'Power and heat', inside: 'motherboard',
  on: 'case', at: [0.55, 2.13, 0.15], size: [0.26, 0.96, 0.32], look: [0.35, 0.2],
  moves: { door: 1, cooler: 1 },
  says: 'They turn 12 volts from the power supply into the volt or so that the processor runs on.',
  also: 'vrm voltage power phases',
  talks: ['power-supply', 'processor'],
  claims: ['vrm'],
} satisfies Part;
