/** The words of the stack and heap playground. */
import type { ClaimId } from './claims';
import { FRAME, STACK_SIZE, type State } from '../model/playground';

export const PAGE: { title: string; claims: ClaimId[] } = { title: 'The stack and the heap', claims: ['stack-frame', 'heap', 'free-keeps', 'leak', 'dangling', 'overflow', 'gaps'] };
export const INTRO = {
  simple: ['A program keeps most of its notes in two places. The stack holds what each running function needs. The heap holds things that must last longer.'],
  curious: ['A program is made of small jobs called functions. Calling one puts a frame on the stack, with room for its own notes, and the frame goes when the job is done. Whatever must last longer goes on the heap, and stays until the program gives it back. Both lie in the memory sticks.'],
  expert: ['Each button feeds one step to a RISC-V program on the model processor. Its stack is one page of 4,096 bytes that grows towards lower addresses. Its heap is 320 bytes, handed out first fit, with a 16-byte header before each block. Both are ordinary memory. Real stacks are usually megabytes, and small functions often do without a frame. Many real allocators keep separate lists for different sizes.'],
};
export const and = (names: string[]) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');

/** What the last step did, in words. */
export function tell({ event: e, frames }: State): string {
  const lost = and(e.lost), them = e.lost.length > 1 ? 'them' : 'it';
  switch (e.kind) {
    case 'start': return 'One function is running: main. What should it do?';
    case 'call': return `${frames.at(-2)!.name} called ${e.name}. A new frame of ${FRAME} bytes is on the stack, with room for its variables and the way back.`;
    case 'return': return `${e.name} returned. Its frame is gone, and its variables with it.${lost ? ` Nobody gave back ${lost}, and now nothing points to ${them}. That is a leak.` : ''}`;
    case 'new': return `${e.name} is a block of ${e.size} bytes on the heap. The variable on the stack holds only its address.`;
    case 'free': return e.reused ? `That address was out of date. It led to ${e.reused}, so ${e.reused} was given back by mistake.` : `${e.name} was given back. The variable still points there, and the old bytes are still there too.`;
    case 'use': return `The program followed the address and read “${e.read}”.`;
    case 'stale': return e.reused ? `The program asked for ${e.name}, but that block belongs to ${e.reused} now. It read “${e.read}”.` : `${e.name} was already given back, but its address still leads there. The program read ${e.read ? `what was left: “${e.read}”` : 'nothing that makes sense'}. This is a use after free.`;
    case 'lose': return lost ? `The program forgot where ${e.name} is. The block is still in use, and nothing points to it. That is a leak.` : `The variable that held ${e.name} is empty again.`;
    case 'no room': return e.free! >= e.size! ? `${e.name} needs ${e.size} bytes. ${e.free} are free, but in pieces, and the biggest holds ${e.biggest}.` : `${e.name} needs ${e.size} bytes, and only ${e.free} are free.`;
    case 'overflow': return `Each call added a frame until all ${STACK_SIZE.toLocaleString('en')} bytes of the stack were full. The next frame would lie on memory the program does not have, so it is stopped. This is a stack overflow.`;
    case 'freed twice': return `${e.name} had already been given back. This allocator notices and stops the program. Others carry on with a damaged heap.`;
    case 'end': return `main returned, so the program is over. The operating system takes back all of its memory${lost ? `, even ${lost}, which nobody gave back` : ''}.`;
  }
}
