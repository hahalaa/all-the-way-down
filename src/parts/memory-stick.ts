import type { Part } from './index';

export default {
  name: 'Memory stick', group: 'Remembering', inside: 'motherboard',
  on: 'case', at: [1.73, 2.13, 0.23], size: [0.26, 1.36, 0.36], look: [-0.35, 0.2],
  moves: { door: 1, cooler: 1 },
  says: 'Memory holds the programs and data in use now, and forgets everything when the power goes.',
  also: 'ram dimm dram ddr memory',
  talks: ['memory-controller'],
  holds: 'Running programs and their data',
  software: 'The code of every running program, its stack and heap, which are the two places it keeps its data, and the operating system’s own notes. Neighbouring bytes are dealt out over four of the eight chips, and longer stretches over both sticks.',
  watch: 'lens',
  more: {
    looks: 'A thin board about 13 cm long, standing on its edge in a slot. Eight black chips sit in a row, and gold contacts line the bottom.',
    talk: 'Only the processor’s memory controller talks to it, over more than a hundred short wires. The graphics card has memory of its own.',
    missing: 'The computer would not start. The processor would have nowhere to put the programs it reads from the drive.',
    works: {
      simple: 'Every byte has a number, its address. Ask for an address and the stick hands back what is stored there.',
      curious: 'The chips are grids of cells, and every byte, a group of eight bits, has its place in them. The processor sends the row and the column, and the chips send back what is there. Any place can be reached about equally fast, but in the time an answer takes, a core could have done hundreds of steps.',
      expert: 'This is a 16 GB module with eight chips that each pass eight bits at a time. Each chip has 32 banks in 8 groups, and each bank can have one row open. Reading from a row that is already open is quicker than opening another. The model on this site maps addresses to chips, banks, rows and columns with a simple rule; real controllers mix the bits further.',
    },
  },
  claims: ['dimm', 'drive', 'x8', 'interleave', 'cache', 'banks'],
} satisfies Part;
