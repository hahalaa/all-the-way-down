/** Every word of the journey, written once. The page, screen readers and the version without 3D all use this. */
import { REGIONS, type Journey } from '../model/app';
import type { ClaimId } from './claims';

export type StopId = 'desk' | 'key' | 'computer' | 'system' | 'processor' | 'transistor' | 'heap' | 'lens' | 'cells' | 'pixel' | 'return';

export type Stop = {
  id: StopId;
  title: string;
  /** The same in one or two plain sentences. */
  simple: (j: Journey) => string[];
  /** Paragraphs of the main text. */
  text: (j: Journey) => string[];
  /** For experts: exact terms, and what the picture leaves out. */
  fine: (j: Journey) => string;
  claims: ClaimId[];
  /** How many times slower than real life the scene runs, in words. Left out where nothing is slowed. */
  slow?: string;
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
    simple: () => ['Press a letter and follow it through the whole computer, all the way down and back.'],
    text: () => ['Press a letter. You will follow it through the whole computer, down to a single switch, and back up to one dot of light on this screen.'],
    fine: () => 'The computer on the desk is typical of modern desktops and copies no particular model. The computer and the desk are drawn to scale. The instructions, memory, page table, heap and adder are working models that run in your browser. The rest is illustration based on the sources listed.',
    claims: ['sizes'],
    picture: () => 'A desk by a window with a monitor, a keyboard, a mouse and a desktop computer with a glass side. A notes app on the monitor says ALL THE WAY DOWN, with a blinking cursor after it.',
  },
  {
    id: 'key',
    title: 'The key',
    simple: (j) => [`Pressing the key makes two strips of metal touch. The keyboard notices and passes on a number: ${j.key}.`],
    text: (j) => [
      'Your key travels about four millimetres. Partway down, two strips of metal touch, and a small controller inside the keyboard notices.',
      `It knows nothing about letters. All it has to report is that key number ${j.key} is down, and it waits to be asked. The computer asks many times a second.`,
    ],
    fine: (j) => `This is a mechanical switch, one of several kinds in use. The number is a USB usage ID: the letter keys run from 4 to 29, so this one is ${j.key}. Real contacts bounce for a moment, and the controller waits for them to settle.`,
    claims: ['key-travel', 'key-number', 'usb-asks', 'bounce'],
    slow: '100',
    picture: (j) => `The ${j.letter.toUpperCase()} key lifted out of the keyboard with its switch showing: a plunger, a spring and two copper strips. As the key goes down the strips touch and a point of light appears.`,
  },
  {
    id: 'computer',
    title: 'Inside the computer',
    simple: () => ['The number arrives on a big board that joins all the parts. One part does the thinking, one remembers, and one draws the picture.'],
    text: () => [
      'The key number runs down the cable and onto the motherboard, the large board that every other part plugs into.',
      'The processor does the work. The memory next to it holds whatever is being worked on right now. The graphics card draws the picture.',
    ],
    fine: () => 'The board is standard ATX size, 305 by 244 mm. USB may connect through the chipset, as shown here, or straight to the processor.',
    claims: ['atx', 'usb', 'dimm', 'gpu-cores', 'drive', 'psu'],
    picture: () => 'The glass side of the computer swings open. A large circuit board stands upright inside with a tall processor cooler, two memory sticks, a long graphics card and three fans at the front.',
  },
  {
    id: 'system',
    title: 'The operating system',
    simple: (j) => [`One program is in charge of all the others. It sees that the number means ${j.letter}, and wakes up the notes app.`],
    text: (j) => [
      'The arriving key interrupts the processor. A processor has several cores, and each can run one program at a time. Core 1 drops what it was doing, and the operating system, the program in charge of all the others, steps in.',
      `Its keyboard driver looks up key number ${j.key} and finds your letter, ${j.letter}. The notes app has been asleep, waiting for a key. Now it wakes up and gets a turn.`,
    ],
    fine: () => 'The USB hardware asks the keyboard and interrupts the processor when an answer arrives, so the processor does not have to keep checking. This is a small working model of a scheduler with 24 programs and 4 of the cores. Real systems weigh priorities and fairness, and split the keyboard work across several steps.',
    claims: ['interrupt', 'usb-asks', 'scheduler', 'keymap'],
    slow: 'a million',
    picture: (j) => `Programs shown as named slips: twenty are waiting and four are on the processor's cores. The operating system takes over core 1, turns key number ${j.key} into the letter ${j.letter}, and the notes app moves from waiting onto the core.`,
  },
  {
    id: 'processor',
    title: 'One instruction',
    simple: (j) => [`To the computer, ${j.letter} is the number ${j.before}. The app takes away 32 and gets ${j.after}, which is a capital ${j.capital}.`],
    text: (j) => [
      `The app wants a capital. Inside the computer ${j.letter} is the number ${j.before} and ${j.capital} is ${j.after}, so the app takes away 32. That line of code becomes one instruction, and the instruction is a number too.`,
      'A core fetches the instruction, works out what it means, reads your letter from a register (a slot that holds one number), does the sum and puts the answer back. The letter is stored as eight bits, each a 0 or a 1, and only one of them changes.',
    ],
    fine: (j) => `The instruction is addi a0, a0, -32 in the open RISC-V RV64I instruction set, stored as the 32 bits 0xFE050513. Your own device most likely uses a different set, but the steps are alike. ${bits(j.before)} becomes ${bits(j.after)}. Real cores work on many instructions at once and out of order. The chip is normally mounted face down under the metal lid, so we turned it over. This floor plan is simplified.`,
    claims: ['ascii', 'riscv', 'flip-chip', 'out-of-order'],
    slow: 'a billion',
    picture: (j) => `The processor's metal lid lifts and the silicon chip turns over. One core rises from its surface as blocks: fetch, decode, registers, arithmetic unit and cache. Eight tiles read ${bits(j.before)}; one tile flips and they read ${bits(j.after)}.`,
  },
  {
    id: 'transistor',
    title: 'One switch',
    simple: () => ['This is a switch with no moving parts. A small voltage on top lets electricity through underneath. Your computer has billions of them.'],
    text: () => [
      'This is a transistor. Put a voltage on its gate, the strip across the middle, and electrons gather in the silicon underneath. They form a path from one end, the source, to the other, the drain. Take the voltage away and the path is gone.',
      'Modern chips stand the silicon up as a thin fin, so the gate wraps over three sides of it. This gate reads the bit that changed. Before the sum that bit was 1, so it is on.',
      'Four wired together can answer a tiny question: are both of these bits 1? Nine of those circuits can add three bits. A desktop processor has billions of transistors.',
    ],
    fine: () => 'Shown: an n-type transistor, first in the flat shape used for decades, then folded into a fin 7 nm wide and 46 nm tall, a size one manufacturer reported in 2017. The gate grips the fin from three sides. The newest chips wrap the gate all the way round. The curve is a standard textbook model with a 0.3 V threshold and a 0.7 V supply, and a trickle still leaks through when it is off. The four-transistor circuit is a NAND gate, which answers 0 only when both bits are 1. Two of the four are p-type, which work the other way round and switch on when the voltage on the gate is low. Electrons are drawn far larger and fewer than life. Heat keeps them darting in every direction, which is toned down here. The voltage from source to drain carries them across at up to about a third of that speed.',
    claims: ['fet', 'drift', 'fin', 'fin-size', 'nand', 'billions'],
    slow: 'a trillion',
    picture: () => 'A block of silicon with a metal gate across the middle. As the voltage on the gate rises, a glowing channel forms beneath it and points of light stream from the source to the drain. The flat block then folds into a tall thin fin with the gate wrapped over it.',
  },
  {
    id: 'heap',
    title: 'A bigger block',
    simple: () => ['The note was full, so the app asks for a bigger space, copies the note there and gives the old space back.'],
    text: () => [
      'The note was full: 16 characters in a block of 16. The app needs a bigger block, so it asks the heap, the part of its memory it can borrow from and give back to.',
      'The first free gap is too small. The next is big enough. The note is copied across, the old block goes back, and your letter drops in at the end. Look at the old block: it is marked free, yet the letters are still there.',
    ],
    fine: (j) => `These are the real bytes of the working model, with one tile for each byte. The allocator takes the first gap that fits and keeps a 16-byte label in front of every block. The new block is at address ${hex(j.newNote)}. Real allocators keep lists sorted by size to find a gap faster.`,
    claims: ['heap', 'free-keeps', 'grow'],
    slow: '100 million',
    picture: (j) => `A tray of small tiles, each holding one byte, grouped into labelled blocks. The full note, ALL THE WAY DOWN, is copied tile by tile into a new block of 32. The old block fades but keeps its letters. Then the letter ${j.capital} drops into the new block.`,
  },
  {
    id: 'lens',
    title: 'The Software Lens',
    simple: (j) => [`The app only knows a made-up address for your letter. The computer looks up where it really is: ${place(j)}.`],
    text: (j) => [
      `Every place in memory has a number, called its address. The code says to put your letter at the end of the note. For the program, that place is address ${hex(j.va)}.`,
      `But the program’s addresses are private to it. The operating system keeps a list, the page table, that says where in the real memory each one is. Follow the light and you reach the letter itself, in ${place(j)}.`,
    ],
    fine: (j) => `In the code, that place is written note[length]. Numbers that start with 0x are written in base 16. Memory is handed out in pages of 4,096 bytes, and the table has one entry for each page. The light follows the working model: virtual address ${hex(j.va)}, through a three-level Sv39 page table, to physical address ${hex(j.pa)}, then bank group ${j.home.bankGroup}, bank ${j.home.bank}, row ${j.home.row}, column ${j.home.column}. Neighbouring bytes are dealt out across chips and sticks, so the heap page is spread over all 16 chips. Real memory controllers scramble the pattern further.`,
    claims: ['paging', 'interleave', 'x8'],
    picture: (j) => `A thread of light runs from the line note[length] = letter, to the letter in the program's view of memory at ${hex(j.va)}, through the page table's entry for the ${REGIONS[2].name}, to one chip on a real memory stick: ${place(j)}.`,
  },
  {
    id: 'cells',
    title: 'Eight tiny charges',
    simple: (j) => [`Your ${j.capital} is held in eight tiny stores of electricity. Full means 1 and empty means 0.`],
    text: (j) => [
      `Each tube is a capacitor, a tiny store of electric charge, and each one holds one bit. Full is 1 and empty is 0. Together these eight read ${bits(j.after)}: your ${j.capital}.`,
      'The charge is always leaking away, so the chip reads every row and tops it up about thirty times a second. Switch off the power and the letter is gone.',
    ],
    fine: () => 'The eight bits of one byte are drawn side by side here; a real chip may spread them out. Some chips store certain bits the other way round, with charge meaning 0. In a chip each tube is reached through its own transistor. The tubes are also drawn short so that all eight fit in view: real ones can be more than 20 times taller than they are wide. The charges in the background are made up.',
    claims: ['dram-cell', 'tall', 'refresh', 'x8', 'true-anti'],
    slow: '200',
    picture: (j) => `A forest of tall capacitors stretching to the horizon. The eight at the front are made of glass. Those holding a 1 fill with light, and tiles below them read ${bits(j.after)}.`,
  },
  {
    id: 'pixel',
    title: 'One dot of light',
    simple: (j) => [`The graphics card draws the new picture and sends it to the screen. This is one dot of your ${j.capital}: a red, a green and a blue light.`],
    text: (j) => [
      'The app hands over the job of drawing. The graphics card builds the new picture in its own memory and sends it down the cable to the monitor.',
      `The dot in the middle is one pixel of your ${j.capital}. It is really three small lamps, red, green and blue, each with its own brightness. From where you sit, they blur into a single colour.`,
    ],
    fine: () => 'The monitor is a 27-inch panel with 2560 by 1440 pixels, each about 0.23 mm wide. In a liquid crystal panel the three parts are filters over one white backlight; in an OLED panel each part makes its own light. The arrangement of the parts varies.',
    claims: ['subpixel', 'framebuffer', 'panel'],
    picture: (j) => `The surface of the screen, so close that each pixel shows as three upright bars of red, green and blue light. The bars inside the letter ${j.capital} change brightness, which gives it a different colour from the background. A thin frame marks one pixel.`,
  },
  {
    id: 'return',
    title: 'Back at the desk',
    simple: (j) => [`There is your ${j.capital}. The whole trip took less time than a blink.`],
    text: (j) => [
      `There is your ${j.capital}, at the end of the note.`,
      'A screen that draws 60 pictures a second can keep a new letter waiting for up to 17 milliseconds. In that wait alone, a core that ticks three billion times a second ticks 50 million times.',
    ],
    fine: () => '1 ÷ 60 of a second is 16.7 milliseconds, and 3 billion × 0.0167 is 50 million.',
    claims: [],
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
