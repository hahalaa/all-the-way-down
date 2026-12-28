/** Every word of the journey, written once. The page, screen readers and the version without 3D all use this. */
import { REGIONS, type Journey } from '../model/app';
import { SUPPLY, THRESHOLD } from '../model/logic';
import { hex } from '../model/memory';
import chipset from '../parts/chipset';
import fans from '../parts/fans';
import graphics from '../parts/graphics-card';
import memory from '../parts/memory-stick';
import power from '../parts/power-supply';
import processor from '../parts/processor';
import drive from '../parts/ssd';
import type { ClaimId } from './claims';

type StopId = 'desk' | 'key' | 'computer' | 'system' | 'code' | 'processor' | 'gates' | 'transistor' | 'atoms' | 'billions' | 'heap' | 'lens' | 'cells' | 'graphics' | 'pixel' | 'return';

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

const bits = (v: number) => v.toString(2).padStart(8, '0');
const NAMES: Record<string, string> = { '-': 'hyphen', '=': 'equals sign', '[': 'left bracket', ']': 'right bracket', '\\': 'backslash', ';': 'semicolon', "'": 'apostrophe', '`': 'backtick', ',': 'comma', '.': 'full stop' };
/** What to call a character in a sentence, and what kind it is. A bare full stop or comma would be lost among the words. */
export const nameOf = (c: string): string => NAMES[c] ?? c;
const the = (c: string) => (NAMES[c] ? `the ${NAMES[c]}` : c);
export const kindOf = (c: string): string => (/[a-z]/i.test(c) ? 'letter' : /\d/.test(c) ? 'digit' : 'sign');
const place = (j: Journey) => `stick ${j.home.stick + 1}, chip ${j.home.chip + 1}`;

export const STOPS: Stop[] = [
  {
    id: 'desk',
    title: 'All the Way Down',
    simple: () => ['Press a key and follow it through the whole computer, all the way down and back.'],
    text: () => ['Press a key. You will follow it through the whole computer, down to a single switch, and back up to one dot of light on this screen.'],
    fine: () => 'The computer on the desk is typical of modern desktops and copies no particular model. The computer and the desk are drawn to scale. The instructions, memory, page table, heap and adder are working models that run in your browser. The rest is illustration based on the sources listed.',
    claims: ['sizes'],
    picture: () => 'A desk by a window with a monitor, a keyboard, a mouse and a desktop computer with a glass side. A notes app on the monitor says ALL THE WAY DOWN, with a blinking cursor after it.',
  },
  {
    id: 'key',
    title: 'The key',
    simple: (j) => [`Pressing the key makes two strips of metal touch. The keyboard notices and passes on a number: ${j.key}.`],
    text: (j) => [
      'Your key travels about four millimetres. Partway down, two strips of metal touch. The keyboard’s controller, a tiny computer of its own, notices.',
      `It knows nothing about letters. All it can report is that key number ${j.key} is down. The computer asks for news many times a second, and this time there is some.`,
    ],
    fine: () => `This is a mechanical switch, one of several kinds in use. The number is a USB usage ID: every key has a fixed one, and the letters come first, from 4 to 29. Real contacts bounce for a moment, and the controller filters that out.`,
    claims: ['key-travel', 'key-number', 'usb-asks', 'bounce'],
    slow: '100',
    picture: (j) => `The ${nameOf(j.capital)} key lifted out of the keyboard with its switch showing: a plunger, a spring and two copper strips. As the key goes down the strips touch and a point of light appears.`,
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
    simple: (j) => [`One program is in charge of all the others. It sees that the number means ${the(j.letter)}, and wakes up the notes app.`],
    text: (j) => [
      'The part of the computer that keeps asking the keyboard now has news, and interrupts the processor. This processor has eight cores, four of them drawn here, and each runs one program at a time. Core 1 drops what it was doing, and the operating system, the program in charge of all the others, steps in.',
      `Its keyboard driver, the part of it that deals with keyboards, looks up key number ${j.key} and finds your ${kindOf(j.letter)}, ${the(j.letter)}. The notes app has been asleep, waiting for a key. Now it wakes up, gets a turn and is handed ${the(j.letter)}.`,
    ],
    fine: () => 'The USB hardware asks the keyboard and interrupts the processor when an answer arrives, so the processor does not have to keep checking. Many real cores can run two programs at once. This is a small working model of a scheduler with 24 programs and 4 of the cores. Real systems weigh priorities and fairness, and split the keyboard work across several steps.',
    claims: ['interrupt', 'usb-asks', 'scheduler', 'keymap'],
    slow: 'a million',
    picture: (j) => `Programs shown as named slips: twenty are waiting and four are on cores of the processor. The operating system takes over core 1, turns key number ${j.key} into ${the(j.letter)}, and the notes app moves from waiting onto the core.`,
  },
  {
    id: 'code',
    title: 'The code',
    simple: (j) => (j.changes ? [`To the computer, ${j.letter} is the number ${j.before}. This line of the app takes away 32 and gets ${j.after}, which is a capital ${j.capital}.`]
      : [`To the computer, ${the(j.letter)} is the number ${j.before}. This line of the app asks whether it is a letter. It is not, so it stays as it is.`]),
    text: (j) => [
      j.changes ? `The notes app writes everything in capitals. A computer keeps every letter as a number: ${j.letter} is ${j.before} and ${j.capital} is ${j.after}, which is 32 less. So the line lit up here takes away 32.`
        : `The notes app writes every letter as a capital, so it first asks whether your key was a letter. A computer keeps every character as a number, and the small letters run from 97 to 122. ${nameOf(j.letter).replace(/^./, (c) => c.toUpperCase())} is ${j.before}, so it stays as it is.`,
      'People write lines like these. The processor cannot read them, so before the app was ever installed, another program turned each line into instructions, small steps that a processor can do. An instruction is a number as well, written in bits, each of them a 0 or a 1.',
    ],
    fine: (j) => (j.changes ? `The instruction is addi a0, a0, -32 in the open RISC-V RV64I instruction set, stored as 0xFE050513. a0 is a register, a slot in the processor that holds one number.` : `The question takes two comparisons. This is the first: blt a0, t0, which means “jump if a0 is less than t0”, stored as ${hex(j.instruction.word)}. a0 and t0 are registers, slots in the processor that each hold one number, and t0 holds 97.`)
      + ' Your own device most likely uses a different set, but the idea is the same. Some languages are turned into instructions while the program runs.',
    claims: ['ascii', 'riscv', 'compiler'],
    picture: (j) => `A card with the app's code. ${j.changes ? 'The line letter = letter - 32' : "The line if letter is 'a' to 'z'"} is lit, and a thread of light leads from it to one instruction, ${j.changes ? 'addi a0, a0, -32' : 'blt a0, t0, ready'}, and on to a row of 32 tiles, each a 0 or a 1, in groups that say what they mean.`,
  },
  {
    id: 'processor',
    title: 'One instruction',
    simple: (j) => [j.changes ? 'The processor picks up the instruction, does the sum and keeps the answer.' : 'The processor picks up the instruction and does the comparison.'],
    text: (j) => [
      `The processor’s lid is off and its chip is turned over. One of its cores fetches the instruction, works out what it means and reads your ${kindOf(j.letter)} from a register, a slot that holds one number.`,
      j.changes ? 'The arithmetic unit does the sum and the answer goes back into the register. Your letter is stored as one byte, a group of eight bits, and only one of them changes.'
        : `The arithmetic unit compares it with 97, the number for a. ${j.before} is less, so the core skips the line that makes capitals. Your ${kindOf(j.letter)} is stored as one byte, a group of eight bits, and none of them changes.`,
    ],
    fine: (j) => `${j.changes ? `${bits(j.before)} becomes ${bits(j.after)}.` : `The bits are ${bits(j.before)}. To compare two numbers, the unit takes one from the other and looks at the sign.`} Desktop cores work on many instructions at once and out of order. The chip is normally mounted face down under the metal lid, so we turned it over. This floor plan is simplified.`,
    claims: ['ascii', 'riscv', 'flip-chip', 'out-of-order'],
    slow: 'a billion',
    picture: (j) => `The processor's metal lid lifts and the silicon chip turns over. One core rises from its surface as blocks: fetch, decode, registers, arithmetic unit and cache. Eight tiles read ${bits(j.before)}${j.changes ? `; one tile flips and they read ${bits(j.after)}` : ', and stay that way'}.`,
  },
  {
    id: 'gates',
    title: 'Small decisions',
    simple: () => ['The arithmetic unit is built from gates. A gate looks at two bits and gives one answer. Nine of them together can add, and four more can remember.'],
    text: (j) => [
      'The arithmetic unit is built from gates, tiny circuits that take two bits and answer with one. The wires between them carry the bits: a small voltage, the push that moves electricity, means 1, and no voltage means 0. The gates here answer 0 if both bits are 1, and otherwise 1.',
      `Sums are done in columns, as on paper. ${j.changes ? 'Taking away 32 is the same as adding −32.' : 'To compare with 97, the unit adds −97 and looks at the answer.'} Nine gates do one column: one bit of your ${kindOf(j.letter)}, marked “your bit”, a bit of the other number, and the bit carried over.`,
      'Four more remember the answer after the sum has changed, because two of them feed each other in a loop.',
    ],
    fine: (j) => `Shown: bit ${j.column} of the addition, counting from 0. Each gate is a NAND, and any other circuit of this kind can be built from NANDs alone. A processor like this one has 64 columns, and real ones use quicker designs that work out the carries ahead of time. The loop is a D latch; the registers of a real core use an even smaller loop. In life these gates would be packed several times closer.`,
    claims: ['logic-level', 'nand', 'latch', 'carry'],
    slow: 'tens of billions of',
    picture: () => 'Thirteen D-shaped gates joined by wires. The wires that carry a 1 glow. The bits arrive on the left, the change runs from gate to gate, and the sum and the carry come out on the right. The last four gates keep the sum: two of them feed each other in a loop.',
  },
  {
    id: 'transistor',
    title: 'One switch',
    simple: () => ['Each of those gates is made of four switches, much like this one. It has no moving parts. A small voltage on top lets electricity through underneath.'],
    text: () => [
      'A gate like the ones you just saw is four switches, and each switch is a transistor. The strip across its middle is, confusingly, called a gate as well. While there is a voltage on it, electricity can flow from one end to the other through the silicon underneath, the material the chip is made of. Take the voltage away and it stops.',
      'Modern chips stand the silicon up as a thin fin, so the gate wraps over three sides of it. This one folds up too, and then gets “your bit” as it was before the sum: a 1, so it switches on.',
    ],
    fine: () => `Shown: an n-type transistor, first in the flat shape used for decades, then folded into a fin 7 nm wide and 46 nm tall, a size one manufacturer reported in 2017. The newest chips wrap the gate all the way round. The curve is a standard textbook model with a ${THRESHOLD} V threshold and a ${SUPPLY} V supply, and a trickle still leaks through when it is off. Two of the four in a NAND gate are p-type, which work the other way round and switch on when the voltage on the gate is low. Electrons are drawn far larger and fewer than life. Heat keeps them darting in every direction, which is toned down here. The voltage from source to drain carries them across at very roughly a third of that speed.`,
    claims: ['fet', 'drift', 'fin', 'fin-size', 'nand'],
    slow: 'a trillion',
    picture: () => 'A block of silicon with a metal gate across the middle. As the voltage on the gate rises, a glowing channel forms beneath it and points of light stream from the source to the drain. The flat block then folds into a tall thin fin with the gate wrapped over it.',
  },
  {
    id: 'atoms',
    title: 'Inside the silicon',
    simple: () => ['This is as deep as we go. The balls are atoms. The bright dots are electrons, and the gate above pulls them together until they form a path.'],
    text: () => [
      'This is the top of the fin, just under the gate, and as deep as this story goes. Each ball is one atom of silicon, joined to four others. The bright dots are electrons, the tiny charges that an electric current is made of. Heat keeps them jittering, and almost none of them are here while the gate is off.',
      'Now the voltage rises. Its pull reaches through the insulator, the thin clear layer that keeps the gate and the silicon apart, and draws electrons in until they line the surface of the silicon. That is the path, and the electrons moving along it are the current.',
    ],
    fine: () => 'The crystal is drawn to scale: neighbouring atoms are 0.235 nm apart, and the pattern repeats every 0.543 nm. A patch this size would hold only a few electrons, not the dozens shown, and an electron is spread out over many atoms instead of being a dot. Real silicon also has a few foreign atoms mixed in to set how easily it conducts, and the insulator is a layered stack of glass and a denser material.',
    claims: ['lattice', 'fet', 'drift', 'electron-size', 'doping'],
    slow: 'a trillion',
    picture: () => 'A block of crystal: rows of small balls joined by rods in a regular pattern. Above it are a clear insulator and the metal gate. As the gate lights up, fine lines reach down from it and bright dots gather along the top of the crystal.',
  },
  {
    id: 'billions',
    title: 'And back out',
    simple: () => ['One switch, then thousands, then billions. This chip is as big as a fingernail.'],
    text: () => [
      'On the way out you passed that one switch, then its neighbours, then layer on layer of wiring. All of them are on this chip, which is about as big as a fingernail. A desktop processor has billions of transistors.',
      'Everything your computer does, for every program, comes down to these switches, joined into gates that add, compare and remember.',
    ],
    fine: () => 'The chip is drawn 16 by 12 mm with eight cores, within the usual range for a desktop. The wiring you see from further away is a pattern made for this picture.',
    claims: ['billions'],
    picture: () => 'The whole chip, lying face up on the processor. Eight cores and the shared cache show as blocks of fine pattern that shift colour with the light.',
  },
  {
    id: 'heap',
    title: 'A bigger block',
    simple: () => ['The note was full, so the app asks for a bigger space, copies the note there and gives the old space back.'],
    text: (j) => [
      `Your ${kindOf(j.letter)} needs a place at the end of the note, but the note is full: 16 characters in a block of 16 bytes, one for each. So the app asks for a bigger block from the heap, the memory a program can borrow pieces of and give back.`,
      `The first free gap is too small. The next is big enough. The note is copied across, the old block goes back, and your ${kindOf(j.letter)} drops in at the end. Look at the old block: it is marked free, yet the letters are still there.`,
    ],
    fine: (j) => `These are the real bytes of the working model, with one tile for each byte. The allocator takes the first gap that fits and keeps a 16-byte label in front of every block. The new block is at address ${hex(j.newNote)}. Some systems wipe a block when it is given back. Many real allocators keep separate lists for different sizes, to find a gap faster.`,
    claims: ['heap', 'free-keeps', 'grow'],
    slow: '100 million',
    picture: (j) => `A tray of small tiles, each holding one byte, grouped into labelled blocks. The full note, ALL THE WAY DOWN, is copied tile by tile into a new block of 32. The old block fades but keeps its letters. Then ${the(j.capital)} drops into the new block.`,
  },
  {
    id: 'lens',
    title: 'The Software Lens',
    simple: (j) => [`The app only knows a made-up address for your ${kindOf(j.letter)}. The computer looks up where it really is: ${place(j)}.`],
    text: (j) => [
      `The Software Lens shows a program and the hardware under it in one picture, so that you can see where the things in the program really are. Every place in memory has a number, called its address. The code says to put your ${kindOf(j.letter)} at the end of the note. For the program, that place is ${hex(j.va)}, written the way programmers write addresses.`,
      `But the program’s addresses are private to it. The operating system keeps a list, the page table, that says where in the real memory each one is. Follow the light and you reach your ${kindOf(j.letter)} itself, in ${place(j)}.`,
    ],
    fine: (j) => `In the code, that place is written note[length]. The 0x says that a number is in base 16, which has the letters A to F as extra digits. Here memory is handed out in pages of 4,096 bytes, and the table has one entry for each page. The light follows the working model: virtual address ${hex(j.va)}, through a three-level Sv39 page table, to physical address ${hex(j.pa)}, then bank group ${j.home.bankGroup}, bank ${j.home.bank}, row ${j.home.row}, column ${j.home.column}. Neighbouring bytes are dealt out across chips and sticks, so the heap page is spread over all 16 chips. Real memory controllers scramble the pattern further, and a real core keeps the letter in its cache first and writes it to the stick later.`,
    claims: ['paging', 'interleave', 'x8'],
    picture: (j) => `A thread of light runs from the line note[length] = letter, to the letter in the program's view of memory at ${hex(j.va)}, through the page table's entry for the ${REGIONS[2].name}, to one chip on a real memory stick: ${place(j)}.`,
  },
  {
    id: 'cells',
    title: 'Eight tiny charges',
    simple: (j) => [`Your ${nameOf(j.capital)} is held in eight tiny stores of electricity. Full means 1 and empty means 0.`],
    text: (j) => [
      `Each tube is a capacitor, a tiny store of electric charge, and each one holds one bit. Full is 1 and empty is 0. Together these eight read ${bits(j.after)}: your ${nameOf(j.capital)}.`,
      'The charge is always leaking away, so the chip reads every one of its tubes and tops it up about thirty times a second. Switch off the power and it is gone within seconds.',
    ],
    fine: () => 'The eight bits of one byte are drawn side by side here; a real chip may spread them out. Some chips store certain bits the other way round, with charge meaning 0. In a chip each tube is reached through its own transistor. The tubes are also drawn short so that all eight fit in view: real ones can be more than 20 times taller than they are wide. The charges in the background are made up.',
    claims: ['dram-cell', 'tall', 'refresh', 'x8', 'true-anti'],
    slow: '200',
    picture: (j) => `A forest of tall capacitors stretching to the horizon. The eight at the front are made of glass. Those holding a 1 fill with light, and tiles below them read ${bits(j.after)}.`,
  },
  {
    id: 'graphics',
    title: 'Thousands of small cores',
    simple: () => ['The processor hands the drawing over to the graphics card. Its chip has thousands of small cores. Each paints a few hundred dots, all at the same time.'],
    text: (j) => [
      `The note has changed, so it has to be drawn again with your ${nameOf(j.capital)} in it. The processor hands that job to the graphics card. The card comes out of its slot and its cooler comes off, so that you can see the chip.`,
      'In most programs each step waits for the one before, and the processor’s few powerful cores are best at that. In a picture, hardly any dot has to wait for another, so this chip has thousands of simple cores that work in groups, each doing the same thing to many dots at once. The picture is cut into tiles, and each group of cores works out every dot of one tile and then takes the next. The finished tiles collect in the card’s own memory, the chips around this one.',
    ],
    fine: () => 'Shown: 84 groups of 128 cores, 10,752 in all, the same count as one large chip of 2025. The drawing copies no product. Within a group, 32 cores at a time run one instruction in step. Memory on the card is faster than the sticks on the motherboard, but a program first has to move its data there.',
    claims: ['gpu-cores', 'gpu-parallel', 'gpu-tiles', 'vram', 'framebuffer'],
    slow: 'at least 200',
    picture: (j) => `A graphics card without its cooler. The chip in the middle is covered in small blocks, each holding 128 cores, and they light up in beats. Above it the picture of the note fills in tile by tile, all over at once, until it shows ALL THE WAY DOWN and ${the(j.capital)}.`,
  },
  {
    id: 'pixel',
    title: 'One dot of light',
    simple: (j) => [`The finished picture arrives at the screen. This is one dot of your ${nameOf(j.capital)}: a red, a green and a blue light.`],
    text: (j) => [
      'The finished picture runs down the cable to the monitor.',
      `The dot in the middle is one pixel of your ${nameOf(j.capital)}. It is really three small lamps, red, green and blue, each with its own brightness. From where you sit, they blur into a single colour.`,
    ],
    fine: () => 'The monitor is a 27-inch panel with 2560 by 1440 pixels, each about 0.23 mm wide. In a liquid crystal panel the three parts are filters over one white backlight; in an OLED panel each part makes its own light. The arrangement of the parts varies.',
    claims: ['subpixel', 'framebuffer', 'panel'],
    picture: (j) => `The surface of the screen, so close that each pixel shows as three upright bars of red, green and blue light. The bars inside ${the(j.capital)} change brightness, which gives it a different colour from the background. A thin frame marks one pixel.`,
  },
  {
    id: 'return',
    title: 'Back at the desk',
    simple: (j) => [`There is your ${nameOf(j.capital)}. The whole trip took a fraction of a second.`],
    text: (j) => [
      `There is your ${nameOf(j.capital)}, at the end of the note.`,
      'A screen that draws 60 pictures a second can keep a new letter waiting for up to 17 milliseconds. A core works in ticks, and does a little on each. At three billion ticks a second, that wait alone is 50 million of them.',
      'Now take it apart yourself.',
    ],
    fine: () => '1 ÷ 60 of a second is 16.7 milliseconds, and 3 billion × 0.0167 is 50 million.',
    claims: [],
    picture: (j) => `The desk again. The note on the monitor now ends with ${the(j.capital)}.`,
  },
];

/** Names shown on the open computer, with the sentence from the part's own page. The ids are the scene's names for the shapes. */
export const PARTS = ([
  ['cooler', { ...processor, says: `${processor.says} It sits under this cooler.` }], ['memory', memory], ['graphics', graphics],
  ['drive', drive], ['chipset', chipset], ['power', power], ['fans', fans],
] as const).map(([id, { name, says }]) => ({ id, name, says }));
