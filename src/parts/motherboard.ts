import type { Part } from './index';

export default {
  name: 'Motherboard', group: 'The base', inside: 'case',
  on: 'case', at: [1.22, 1.525, 0.02], size: [2.44, 3.05, 0.1], look: [0.12, 0.1],
  pin: [2.25, 2.3, 0.05],
  moves: { door: 1, cooler: 1 },
  says: 'The motherboard joins all the other parts and carries power and data between them.',
  also: 'mainboard mobo circuit board logic board',
  talks: ['processor', 'memory-stick', 'graphics-card', 'ssd', 'chipset'],
  holds: 'Nothing of its own',
  software: 'It is how your programs reach every other part. When the computer starts, the firmware, a small program kept in a chip on the board, lists what is plugged in. Then the operating system loads a driver for each part.',
  watch: 'system',
  more: {
    looks: 'A flat green or black board about the size of a dinner tray, standing upright in the case. Thin copper lines run between hundreds of small parts, and the big parts plug into sockets and slots.',
    talk: 'The processor sits in the middle of the traffic. Memory and the graphics card have their own direct lines to it. Slower things, such as USB and the network, go through the chipset.',
    missing: 'Nothing would be connected. Every part would sit in the case with no power and nobody to talk to.',
    works: {
      simple: 'Copper lines printed on the board carry power and signals from part to part, like roads between towns.',
      curious: 'The board is a stack of thin layers with copper lines printed on them. Some layers carry signals and others spread power. Lines that carry one group of signals are drawn equally long, so that the signals arrive together: that is what the wiggles are for.',
      expert: 'This is standard ATX size, 305 by 244 mm. Boards like it usually have four to eight copper layers, kept apart by glass fibre and resin and joined by plated holes. Memory lines are matched in length within each group, and fast links such as PCI Express travel as pairs that carry opposite signals. Only the top layer is drawn, and its lines are simplified.',
    },
  },
  claims: ['atx', 'pcb', 'traces'],
} satisfies Part;
