/** The words of the "What happens when..." pages. */
import type { ClaimId } from './claims';
import type { Depth } from '../ui';

export type Question = { id: string; title: string; menu: string; also: string; slow: string; /** The parts of the computer it takes place in. */ parts: string[]; claims: ClaimId[]; intro: Record<Depth, string[]> };

export const QUESTIONS: Question[] = [
  {
    id: 'cache', title: 'What happens when the data is close by, and when it is not?', menu: 'data is close by, or not?',
    also: 'cache miss hit locality memory speed slow loop array l1', slow: 'about a million', parts: ['caches', 'memory-stick'], claims: ['cache', 'locality'],
    intro: {
      simple: ['Two programs add up the same numbers in a different order. One finishes long before the other, because the numbers it needs next are already close by.'],
      curious: ['Both programs add up the same 128 numbers, laid out in a grid. One goes along the rows, the other down the columns. The processor first asks its cache, a small memory on the chip that keeps copies of what it used last. If the number is not there, it waits for memory, which sends a whole line of eight neighbours. Along a row, the next seven are then already here. Down a column, the next number is always in another line.'],
      expert: ['Each number has 8 bytes, and a line has 64. The model counts 1 ns for a read from the cache and 70 ns for one from memory, and throws out the line that was used longest ago. A real first cache holds hundreds of lines, and the grids that cause this trouble are larger to match. Real processors also notice simple patterns and fetch ahead, which hides part of the cost.'],
    },
  },
  {
    id: 'save', title: 'What happens when I save a file and pull the plug?', menu: 'I save a file and pull the plug?',
    also: 'save file power cut crash fsync disk ssd drive lost write', slow: '', parts: ['memory-stick', 'ssd', 'flash-cell'], claims: ['write-cache', 'flash-erase', 'ssd-controller', 'drive'],
    intro: {
      simple: ['Saving feels instant, but the file may not be on the drive yet. Pull the plug at different moments and see what is left.'],
      curious: ['When an app saves, the operating system copies the file into its own memory and says it is done. Writing to the drive is slower and comes later. The drive leaves the old version alone, writes the new one in an empty place, and then notes where it is. So with a small file like this one, a power cut leaves you the old version or the new one. A bigger file goes across in pieces, so a power cut can leave half of each.'],
      expert: ['The scene leaves out most of the wait: by default Linux writes a changed page after about 30 seconds. A program that cannot take the risk calls fsync, which on Linux returns once the drive reports the data stored. Larger files span many pages, and file systems need a journal or a copy to change several of them as one. A program that saves safely writes a new file, calls fsync, and then renames it over the old one.'],
    },
  },
  {
    id: 'turns', title: 'What happens when twenty programs run at once?', menu: 'twenty programs run at once?',
    also: 'many programs multitasking scheduler thread core share slice busy slow', slow: 'about 20', parts: ['core', 'registers'], claims: ['context-switch', 'interrupt', 'scheduler'],
    intro: {
      simple: ['A core can only run one or two programs at a time. The operating system lets them take turns, so fast that they all seem to run together.'],
      curious: ['Each core here runs one program for a moment. Then the operating system stops it, puts away its registers, and brings in the next one: here, the one that has waited longest. Most programs are asleep and need no turn at all. N is the notes app, asleep until you press a key. Then it goes to the front of the queue, so that you are not kept waiting.'],
      expert: ['The model gives every program an equal turn and keeps one queue for all cores. Desktop Windows uses turns of about 20 to 30 ms, and Linux turns of a few milliseconds. A switch itself takes around a millionth of a second, plus the time to fill the caches again. Real schedulers also keep a program on the same core where they can.'],
    },
  },
];
