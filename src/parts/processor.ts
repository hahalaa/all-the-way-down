import type { Part } from './index';

export default {
  name: 'Processor', group: 'Thinking', inside: 'motherboard',
  on: 'case', at: [0.98, 2.12, 0.065], size: [0.38, 0.38, 0.05], look: [0.25, 0.4],
  moves: { door: 1, cooler: 1 },
  says: 'The processor carries out the instructions of every program, one small step at a time.',
  also: 'cpu central processing unit chip brain',
  talks: ['memory-stick', 'graphics-card', 'chipset', 'regulators'],
  holds: 'Programs taking turns',
  software: 'Every program that is running takes turns here. With eight cores, eight can run at the same moment, and the operating system swaps them many times a second.',
  watch: 'processor',
  more: {
    looks: 'A flat square about four centimetres across. What you see is a metal lid. The chip is underneath, thinner than a coin, and on its surface repeated patterns mark the cores and the caches.',
    talk: 'It asks the memory for instructions and data, tells the graphics card what to draw, and is interrupted by the chipset when a key is pressed or data arrives. The voltage regulators beside it feed it power.',
    missing: 'Take it out and nothing happens at all. Even the message that something is wrong would need a processor to write it.',
    works: {
      simple: 'It reads an instruction, does what it says, and moves on to the next one, billions of times a second.',
      curious: 'Each core repeats the same loop: fetch an instruction, work out what it means, read the numbers it needs, do the sum, and store the answer. Each step is small. The speed comes from doing billions of them a second and from never waiting when there is something else to do.',
      expert: 'Real cores decode several instructions at once, run them as soon as their inputs are ready, and put the results back in order. They guess which way each branch will go and start early. The core on this site is simpler: it runs RV64I, one instruction at a time, and passes the official tests of that instruction set.',
    },
  },
  claims: ['flip-chip', 'out-of-order', 'billions', 'riscv'],
} satisfies Part;
