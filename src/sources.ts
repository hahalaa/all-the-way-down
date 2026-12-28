/** The popup that leads from any claim to its source. */
import { CLAIMS, type ClaimId } from './content/claims';
import { STOPS } from './content/stops';
import { $, button, el } from './ui';

type Page = { title: string; claims: readonly ClaimId[] };
/** Every page that makes claims. Pages beyond the story add themselves when they arrive. */
export const PAGES: Page[] = [...STOPS];

const ABOUT = [
  'Working models: the notes app, its instructions, registers and memory, the heap, the stack, the page table, the choice of memory chip, the scheduler, the cache, the saving of a file, and the gates built from transistors. They respond to what you do.',
  'The processor model runs RV64I, the open base instruction set of RISC-V, and passes its official tests. Your own device most likely uses a different set.',
  'Everything else is illustration, drawn from the sources below. Every shape is made by code, and no real product is copied.',
];

export function showSources(page?: Page): void {
  const d = $<HTMLDialogElement>('sources'), only = page?.claims.length ? page : undefined;
  const list = (only ? [only] : PAGES.filter((x) => x.claims.length)).flatMap((x) => [
    el('h3', { textContent: x.title }),
    el('ul', {}, ...x.claims.map((id) => {
      const c = CLAIMS[id];
      return el('li', {}, `${c.says} `, ...c.sources.flatMap((r, i) => [i ? ', ' : '', el('a', { href: r.url, rel: 'noreferrer', target: '_blank', textContent: r.name })]), ` (checked ${c.checked})`);
    })),
  ]);
  const shut = () => d.close();
  d.replaceChildren(
    el('button', { type: 'button', className: 'shut', ariaLabel: 'Close sources', textContent: '\u00d7', onclick: shut }),
    el('h2', { id: 'sources-title', textContent: only ? `Sources: ${only.title}` : 'Sources' }), ...(only ? [] : ABOUT.map((textContent) => el('p', { textContent }))), ...list,
    el('div', { className: 'nav' }, button('Close', shut, 'go'), ...(only ? [button('Every source on the site', () => showSources())] : [])),
  );
  // The area around the popup belongs to the popup too, so tell them apart by position.
  d.onclick = (e) => {
    const r = d.getBoundingClientRect();
    if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
  };
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
