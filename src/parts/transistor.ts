import type { Part } from './index';

export default {
  name: 'Transistor', group: 'Foundations', inside: 'logic-gate',
  on: 'switch', at: [0, 0.6, 0], size: [9, 9, 9],
  scene: 'transistor',
  says: 'A transistor is a switch with no moving parts. A small voltage on its gate lets current through underneath.',
  also: 'fet mosfet finfet switch',
  talks: ['electrons'],
  holds: 'One bit',
  software: 'Every bit a program works on is some transistor being on or off.',
  watch: 'transistor',
  more: {
    looks: 'A tall thin fin of silicon with a strip of metal, the gate, wrapped over it. More than a million would fit in a square a tenth of a millimetre wide.',
    talk: 'Its drain is wired to the gates of other transistors. When it switches, it switches them.',
    missing: 'There would be no computer in a box. Machines before it used glass valves, and a much weaker one filled a room.',
    works: {
      simple: 'Voltage on the gate opens a path for electrons. Take it away and the path is gone.',
      curious: 'The silicon between the two ends does not conduct well by itself. A voltage on the gate pulls electrons to the surface under it, and they form a channel from one end to the other. Nothing moves except charge, so it can switch billions of times a second.',
      expert: 'Shown: an n-type field-effect transistor, first flat, then as a fin 7 nm wide and 46 nm tall. The model has a 0.3 V threshold and a 0.7 V supply, with a small leak below the threshold. P-type transistors do the reverse, and a gate that pairs the two kinds draws almost no current while it is still.',
    },
  },
  claims: ['fet', 'fin', 'fin-size', 'billions', 'density', 'valves', 'nand'],
} satisfies Part;
