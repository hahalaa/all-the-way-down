import type { Part } from './index';

export default {
  name: 'Transistor', group: 'Foundations', inside: 'logic-gate',
  on: 'switch', at: [0, 0.6, 0], size: [9, 9, 9],
  scene: 'transistor',
  says: 'A transistor is a switch with no moving parts. A small voltage on its gate turns the current underneath on or off.',
  also: 'fet mosfet finfet switch',
  talks: ['electrons'],
  holds: 'One bit',
  software: 'Every step of every program comes down to transistors like this one, switching on and off.',
  watch: 'transistor',
  more: {
    looks: 'A tall thin fin of silicon with a strip of metal, the gate, wrapped over it. More than a million would fit in a square a tenth of a millimetre wide.',
    talk: 'One of its ends, the drain, leads to the gates of other transistors, so when it switches, it can switch them.',
    missing: 'There would be no computer in a box. The machines before it used glass valves, filled a room and could do far less.',
    works: {
      simple: 'Voltage on the gate opens a path for electrons. Take it away and the path is gone.',
      curious: 'The voltage on the gate gathers electrons into a path between the two ends. Nothing else has to move, so it can switch billions of times a second.',
      expert: 'Shown: an n-type field-effect transistor. The electrons under its gate form a channel only above a threshold voltage, and a small current leaks below it. P-type transistors do the reverse, and a gate that pairs the two kinds draws almost no current while it is still.',
    },
  },
  claims: ['fet', 'fin', 'billions', 'density', 'valves', 'nand'],
} satisfies Part;
