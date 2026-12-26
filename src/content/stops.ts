/** Every word of the journey, written once. The page, screen readers and the version without 3D all use this. */
import { REGIONS, type Journey } from '../model/app';
import type { ClaimId } from './claims';

export type StopId = 'desk' | 'key' | 'computer' | 'system' | 'processor' | 'transistor' | 'heap' | 'lens' | 'cells' | 'pixel' | 'return';

export type Stop = {
  id: StopId;
  title: string;
  /** Paragraphs of the main text. */
  text: (j: Journey) => string[];
  /** Exact terms, and what the picture leaves out. */
  fine: (j: Journey) => string;
  claims: ClaimId[];
  /** How far time has been slowed here. */
  time: string;
  /** What the picture shows, for people who cannot see it. */
  picture: (j: Journey) => string;
};

const hex = (v: number) => `0x${v.toString(16).toUpperCase()}`;
const bits = (v: number) => v.toString(2).padStart(8, '0');
const place = (j: Journey) => `stick ${j.home.stick + 1}, chip ${j.home.chip + 1}`;

export const STOPS: Stop[] = [
  {
    id: 'desk',
    title: 'All the Way Down',
    text: () => ['Press a letter. You will follow it through the whole computer, down to a single switch, and back up to one dot of light on this screen.'],
    fine: () => 'The computer on the desk is a general modern desktop, not a particular model. It is drawn to scale. The instructions, memory, page table, heap and adder are working models that run in your browser. The rest is illustration based on the sources listed.',
    claims: ['sizes'],
    time: 'Time is running',
    picture: () => 'A desk by a window with a monitor, a keyboard, a mouse and a desktop computer with a glass side. A notes app on the monitor says ALL THE WAY DOWN, with a blinking cursor below.',
  },
  {
    id: 'key',
    title: 'The key',
    text: (j) => [
      'Your key travels about four millimetres. Partway down, two strips of metal touch, and a small controller inside the keyboard notices.',
      `It knows nothing about letters. All it has to report is that key number ${j.key} is down, and it waits to be asked. The computer asks many times a second.`,
    ],
    fine: (j) => `This is a mechanical switch, one of several kinds in use. The number is a USB usage ID: the letter keys run from 4 to 29, so this one is ${j.key}. Real contacts bounce for a moment, and the controller waits for them to settle.`,
    claims: ['key-travel', 'key-number', 'usb-asks', 'bounce'],
    time: '1 second here is about 10 milliseconds',
    picture: (j) => `The ${j.letter.toUpperCase()} key lifted out of the keyboard with its switch showing: a plunger, a spring and two copper strips. As the key goes down the strips touch and a point of light appears.`,
  },
  {
    id: 'computer',
    title: 'Inside the computer',
    text: () => [
      'The key number runs down the cable and onto the motherboard, the large board that every other part plugs into.',
      'The processor does the work. The memory next to it holds whatever is being worked on right now. The graphics card draws the picture. Choose a name to see what that part is for.',
    ],
    fine: () => 'The board is standard ATX size, 305 by 244 mm. USB may connect through the chipset, as shown here, or straight to the processor. The memory sits close to the processor, and the wires between them are matched in length so the bits arrive together.',
    claims: ['atx', 'usb', 'wire-length', 'dimm', 'gpu-cores', 'drive', 'psu'],
    time: 'Time is stopped',
    picture: () => 'The glass side of the computer swings open. A large circuit board stands upright inside with a tall processor cooler, two memory sticks, a long graphics card and three fans at the front.',
  },
  {
    id: 'system',
    title: 'The operating system',
    text: (j) => [
      'The hardware interrupts. Core 1 drops the program it was running, and the operating system steps in.',
      `Its keyboard driver looks up key number ${j.key} and finds your letter, ${j.letter}. The notes app has been asleep, waiting for a key. Now it wakes up and gets a turn.`,
    ],
    fine: () => 'The USB hardware asks the keyboard and interrupts the processor when an answer arrives, so the processor does not have to keep checking. This is a small working model of a scheduler with 24 programs and 4 of the cores. Real systems weigh priorities and fairness, and split the keyboard work across several steps.',
    claims: ['interrupt', 'usb-asks', 'scheduler', 'keymap'],
    time: '1 second here is about 1 microsecond',
    picture: (j) => `Programs shown as named slips: twenty are waiting and four are on the processor's cores. The operating system takes over core 1, turns key number ${j.key} into the letter ${j.letter}, and the notes app moves from waiting onto the core.`,
  },
  {
    id: 'processor',
    title: 'One instruction',
    text: (j) => [
      `The app wants a capital. Inside the computer ${j.letter} is the number ${j.before} and ${j.capital} is ${j.after}, so the app takes away 32. That line of code becomes one instruction, which is itself just 32 bits.`,
      'A core fetches the instruction, works out what it means, reads your letter from a register, does the sum and puts the answer back. Of the eight bits, only one changes.',
    ],
    fine: (j) => `The instruction is addi a0, a0, -32 in the open RISC-V RV64I instruction set, encoded as 0xFE050513. Your own device most likely uses a different set, but the steps are alike. ${bits(j.before)} becomes ${bits(j.after)}. Real cores work on many instructions at once and out of order. The chip is normally mounted face down under the metal lid, so we turned it over. This floor plan is simplified.`,
    claims: ['ascii', 'riscv', 'flip-chip', 'out-of-order'],
    time: '1 second here is about 1 nanosecond',
    picture: (j) => `The processor's metal lid lifts and the silicon chip turns over. One core rises from its surface as blocks: fetch, decode, registers, arithmetic unit and cache. Eight tiles read ${bits(j.before)}; one tile flips and they read ${bits(j.after)}.`,
  },
  {
    id: 'transistor',
    title: 'One switch',
    text: () => [
      'This is a transistor. A voltage on its gate, the part in your letter’s colour, pulls electrons to the surface of the silicon until they form a path from one side to the other. Take the voltage away and the path is gone.',
      'This one is reading the bit that changed. Four transistors make a gate that can decide. Nine of those gates can add three bits. A desktop processor has billions of transistors, and nearly all of them work like this one.',
    ],
    fine: () => 'Shown: an n-type transistor, first in the flat shape used for decades, then folded into a fin 7 nm wide and 46 nm tall, a size one manufacturer reported in 2017. The gate grips the fin from three sides. The newest chips wrap the gate all the way round. The curve is a standard textbook model with a 0.3 V threshold and a 0.7 V supply, and a trickle still leaks through when it is off. Electrons are drawn far larger and fewer than life. They jitter with heat at all times, and the voltage only adds a slow drift.',
    claims: ['fet', 'drift', 'fin', 'fin-size', 'nand', 'billions'],
    time: '1 second here is about 1 picosecond',
    picture: () => 'A block of silicon with a metal gate across the middle. As the voltage on the gate rises, points of light fill the channel beneath it and drift across. The flat block then folds into a tall thin fin with the gate wrapped over it.',
  },
  {
    id: 'heap',
    title: 'A bigger block',
    text: () => [
      'The note was full: 16 characters in a block of 16. The app needs a bigger block, so it asks the heap, the part of its memory it can borrow from and give back to.',
      'The first free gap is too small. The next is big enough. The note is copied across, your letter is added, and the old block goes back. Look at the old block: it is marked free, yet the letters are still there.',
    ],
    fine: (j) => `These are the real bytes of the working model, with one tile for each byte. The allocator takes the first gap that fits and keeps a 16-byte label in front of every block. The new block is at address ${hex(j.newNote)}. Real allocators keep lists sorted by size to find a gap faster.`,
    claims: ['heap', 'free-keeps', 'grow'],
    time: '1 second here is about 10 nanoseconds',
    picture: (j) => `A tray of small tiles, each holding one byte, grouped into labelled blocks. The full note, ALL THE WAY DOWN, is copied tile by tile into a new block of 32, and the letter ${j.capital} drops in after it. The old block fades but keeps its letters.`,
  },
  {
    id: 'lens',
    title: 'The Software Lens',
    text: (j) => [
      `The code calls the place where your letter goes note[length]. The program knows it by an address, ${hex(j.va)}.`,
      `That address is private to the program. The page table says which real page of memory it stands for. Follow the light and you reach the letter itself, in ${place(j)}.`,
    ],
    fine: (j) => `The light follows the working model: virtual address ${hex(j.va)}, through a three-level Sv39 page table, to physical address ${hex(j.pa)}, then bank group ${j.home.bankGroup}, bank ${j.home.bank}, row ${j.home.row}, column ${j.home.column}. Neighbouring bytes are dealt out across chips and sticks, so the heap page is spread over all 16 chips. Real memory controllers scramble the pattern further.`,
    claims: ['paging', 'interleave', 'x8'],
    time: 'Time is stopped',
    picture: (j) => `A thread of light runs from the line note[length] = letter, to the letter in the program's view of memory at ${hex(j.va)}, through the page table's entry for the ${REGIONS[2].name}, to one chip on a real memory stick: ${place(j)}.`,
  },
  {
    id: 'cells',
    title: 'Eight tiny charges',
    text: (j) => [
      `Each tube is a capacitor, a tiny store of electric charge, and each one holds one bit. Full is 1 and empty is 0. Together these eight read ${bits(j.after)}: your ${j.capital}.`,
      'The charge is always leaking away, so the chip reads every row and tops it up about thirty times a second. Switch off the power and the letter is gone.',
    ],
    fine: () => 'The eight bits of one byte are drawn side by side here; a real chip may spread them out. Some chips store certain bits the other way round, with charge meaning 0. The tubes are simplified: in a chip each is reached through its own transistor. The charges in the background are made up.',
    claims: ['dram-cell', 'refresh', 'x8', 'true-anti'],
    time: '1 second here is about 5 milliseconds',
    picture: (j) => `A forest of tall capacitors stretching to the horizon. The eight at the front are made of glass. Those holding a 1 fill with light, and tiles below them read ${bits(j.after)}.`,
  },
  {
    id: 'pixel',
    title: 'One dot of light',
    text: (j) => [
      'The app hands over the job of drawing. The graphics card builds the new picture in its own memory and sends it down the cable to the monitor.',
      `The dot in the middle is one pixel of your ${j.capital}. It is really three small lamps, red, green and blue. From where you sit, they blur into a single colour.`,
    ],
    fine: () => 'The monitor is a 27-inch panel with 2560 by 1440 pixels, each about 0.23 mm wide. In a liquid crystal panel the three parts are filters over one white backlight; in an OLED panel each part makes its own light. The arrangement of the parts varies.',
    claims: ['subpixel', 'framebuffer', 'panel'],
    time: 'Time is stopped',
    picture: (j) => `The surface of the screen, so close that each pixel shows as three upright bars of red, green and blue light. The bars that belong to the letter ${j.capital} light up.`,
  },
  {
    id: 'return',
    title: 'Back at the desk',
    text: (j) => [
      `Time moves again, and there is your ${j.capital}.`,
      'A screen that draws 60 pictures a second can keep a new letter waiting for up to 17 milliseconds. In that wait alone, a core that ticks three billion times a second ticks 50 million times.',
    ],
    fine: () => '1 ÷ 60 of a second is 16.7 milliseconds, and 3 billion × 0.0167 is 50 million. This is the first, thin version of the journey: more parts, and the freedom to take the whole computer apart, come next.',
    claims: [],
    time: 'Time is running',
    picture: (j) => `The desk again. The note on the monitor now ends with the letter ${j.capital}.`,
  },
];

/** Names shown on the open computer, with one sentence each. */
export const PARTS = [
  { id: 'cooler', name: 'Processor', says: 'Under this cooler sits the processor, the chip that carries out every program’s instructions.' },
  { id: 'memory', name: 'Memory', says: 'Two memory sticks hold the programs and data in use now, and forget everything without power.' },
  { id: 'graphics', name: 'Graphics card', says: 'The graphics card has thousands of small cores that work out the colour of every pixel.' },
  { id: 'drive', name: 'Drive', says: 'The solid-state drive keeps your files and programs when the power is off.' },
  { id: 'chipset', name: 'Chipset', says: 'The chipset connects slower parts, such as USB and network, to the processor.' },
  { id: 'power', name: 'Power supply', says: 'The power supply turns mains electricity into the low, steady voltages the parts need.' },
  { id: 'fans', name: 'Fans', says: 'The fans keep air moving past the parts that get hot.' },
] as const;
