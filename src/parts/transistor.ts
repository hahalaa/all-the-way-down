import type { Part } from './index';

export default {
  name: 'Transistor', group: 'Foundations', inside: 'logic-gate',
  on: 'switch', at: [0, 0.6, 0], size: [9, 9, 9],
  scene: 'transistor',
  says: 'A transistor is a switch with no moving parts. A small voltage on its gate turns the current underneath on or off.',
  also: 'fet mosfet finfet switch',
  talks: ['electrons'],
  holds: 'One bit',
  software: 'Every step of every program ends up as transistors like this one, switching on and off.',
  watch: 'transistor',
  more: {
    looks: 'A tall thin fin of silicon with a strip of metal, the gate, wrapped over it. More than a million would fit in a square a tenth of a millimetre wide.',
    talk: 'Its drain leads to the gates of other transistors, so when it switches, it can switch them.',
    missing: 'There would be no computer in a box. Machines before it used glass valves, and a much weaker one filled a room.',
    works: {
      simple: 'Voltage on the gate opens a path for electrons. Take it away and the path is gone.',
      curious: 'By itself, the silicon between the two ends lets hardly any current through. The gate changes that without touching it, because the pull of its voltage reaches through a thin insulator. Only electrons have to move, so it can switch billions of times a second.',
      expert: 'Shown: an n-type field-effect transistor, first flat, then as a fin 7 nm wide and 46 nm tall. The model has a 0.3 V threshold and a 0.7 V supply, with a small leak below the threshold. P-type transistors do the reverse, and a gate that pairs the two kinds draws almost no current while it is still.',
    },
  },
  claims: ['fet', 'fin', 'fin-size', 'billions', 'density', 'valves', 'nand'],
} satisfies Part;
