/** Looking around freely: a page for each part, the whole computer taken apart, the search, and scrolling from one part into the next. */
import { PAGE } from './content/playground';
import { STOPS } from './content/stops';
import { QUESTIONS } from './content/what-if';
import { GROUPS, outward, PARTS, search, within } from './parts';
import type { Room, Shell } from './rooms';
import type { Director } from './scene/journey';
import { PAGES, showSources } from './sources';
import { button, calm, caption, el, reading, say } from './ui';

PAGES.push({ title: 'The parts of the computer', claims: [...new Set([...PARTS.values()].flatMap((p) => p.claims))] });
const INSIDE = 'Everything inside';
export const page = (id: string) => `part-${id}`;
export const isPart = (place: string) => place.startsWith('part-') && PARTS.has(place.slice(5));

/** Other words for the stops of the story and the pages beyond it, for the search. */
const ALSO: Record<string, string> = {
  ...Object.fromEntries(QUESTIONS.map((q) => [q.id, q.also])),
  key: 'press bounce contact usb report code',
  system: 'interrupt thread scheduler app window queue os kernel',
  code: 'source compiler machine binary bits opcode instruction program risc-v ascii number',
  processor: 'fetch decode execute instruction add',
  gates: 'nand logic boolean adder latch carry binary',
  atoms: 'silicon electron atom field crystal channel',
  graphics: 'gpu shader picture draw tile frame buffer parallel ai',
  heap: 'heap stack allocate copy pointer object string',
  lens: 'virtual memory page table address translation physical process',
  cells: 'bit byte capacitor dram refresh',
  pixel: 'pixel screen colour frame gpu draw',
  playground: 'memory leak malloc free allocate pointer frame call return overflow gap fragmentation',
  apart: 'explode taken apart open list all parts',
};
const spots = [...STOPS.map((s) => ({ to: s.id, name: s.title })), { to: 'playground', name: PAGE.title }, { to: 'apart', name: INSIDE }, ...QUESTIONS.map((q) => ({ to: q.id, name: q.title }))].flatMap((p) => (ALSO[p.to] ? [{ ...p, words: `${p.name} ${ALSO[p.to]}`.toLowerCase() }] : []));

/** A search box with what it finds below it. `go` gets the place that was chosen. */
export function finder(go: (place: string) => void): HTMLElement {
  const box = el('input', { type: 'search', id: 'find', placeholder: 'Find a part or an idea', ariaLabel: 'Find a part or an idea', autocomplete: 'off' }), list = el('ul', { className: 'found' }), count = el('p', { className: 'sr', ariaLive: 'polite' });
  box.oninput = () => {
    const words = box.value.toLowerCase().split(/\s+/).filter(Boolean);
    const found = [
      ...search(box.value).map((id) => ({ to: page(id), name: PARTS.get(id)!.name })),
      ...spots.filter((s) => words.length && words.every((w) => s.words.includes(w))),
    ].slice(0, 7);
    list.replaceChildren(...found.map((f) => el('li', {}, button(f.name, () => go(f.to), 'plain'))));
    count.textContent = words.length ? `${found.length} found` : '';
    if (words.length && !found.length) list.append(el('li', { textContent: 'Nothing here goes by that name.' }));
  };
  box.onkeydown = (e) => {
    if (e.key === 'Enter') list.querySelector('button')?.click();
  };
  return el('div', { className: 'finder' }, box, list, count);
}

/** Switches every name between the part and what the software keeps in it. */
const lens = (shell: Shell) => {
  const b = button('Software Lens', () => {
    reading.lens = !reading.lens;
    shell.redraw();
    document.getElementById('lens')?.focus();
  }, 'plain switch');
  b.id = 'lens';
  b.setAttribute('aria-pressed', String(reading.lens));
  return b;
};
export const names = (shell: Shell, ids: string[]) => el('div', { className: 'chips' }, ...ids.map((id) => button(PARTS.get(id)!.name, () => shell.travel(page(id)), 'chip')));

/** The parts whose names fit in the picture now: this one, what is in it, and what is next to it. Those hidden behind something are left out. */
function near(d: Director, id: string | undefined, most: number): string[] {
  const seen = d.inView(), kids = id ? within(id) : [...seen.keys()], { inside } = PARTS.get(id ?? 'desk')!;
  // From behind the case, the parts on its other side are out of sight.
  const others = Math.abs(PARTS.get(id ?? 'desk')!.look?.[0] ?? 0) > 1 ? [] : [...seen].filter(([k, area]) => k !== id && k !== 'desk' && !kids.includes(k) && area > 2400 && (PARTS.get(k)!.inside === inside || k === inside || kids.includes(PARTS.get(k)!.inside))).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  // In the window, with neither another part nor the words before it.
  const open = (k: string) => {
    const at = d.spot(k), top = at && document.elementFromPoint(at.x, at.y);
    return !!top && !caption.contains(top);
  };
  // The main parts first, then the largest.
  kids.sort((a, b) => Number(!!PARTS.get(b)!.more) - Number(!!PARTS.get(a)!.more) || (seen.get(b) ?? 0) - (seen.get(a) ?? 0));
  const clear = [...(id ? [id] : []), ...kids, ...others].filter((k) => seen.has(k) && !outward(id ?? '').slice(1).includes(k) && open(k));
  // The heading already names a part that others stand on.
  if (id && clear.some((k) => kids.includes(k))) clear.splice(clear.indexOf(id), clear.includes(id) ? 1 : 0);
  return clear.slice(0, most);
}

function explorer(shell: Shell, id: string | undefined) {
  let chosen: { key: string; ids: string[] } = { key: '', ids: [] };
  return {
    names: (d: Director) => {
      if (d.stage.flying) return [];
      const key = [d.held, innerWidth, innerHeight].join();
      if (key !== chosen.key) chosen = { key, ids: d.held ? [d.held] : near(d, id, innerWidth < 700 ? 6 : 10) };
      return chosen.ids.flatMap((k) => {
        const { name, holds } = PARTS.get(k)!, text = reading.lens ? holds : name;
        return text ? [d.nameOf(k, text)] : [];
      });
    },
    choose: (to: string) => shell.travel(page(to)),
    picked: id,
    zoom: (d: Director, by: number, x: number, y: number) => zoom(shell, d, id, by, x, y),
  };
}

/** Scrolling leans in or out a little first, then sets off: `by` is above 0 for outwards. `aim` is what the pointer was on, because the picture moves under it. */
const lean = { by: 0, from: '', aim: undefined as string | undefined, way: 1, timer: 0 };
function zoom(shell: Shell, d: Director, id: string | undefined, by: number, x: number, y: number): void {
  if (d.push(by * lean.way * 0.8) !== undefined) {
    lean.by = 0;
    return settle(d, by * lean.way > 0);
  }
  if (d.stage.flying || d.held) return;
  lean.by = lean.by * by < 0 ? by : lean.by + by;
  const { look } = d.stage, from = [id, x, y, look.yaw, look.pitch].join();
  if (from !== lean.from) Object.assign(lean, { from, aim: ahead(d, id, x, y) });
  look.zoom = Math.max(-0.35, Math.min(0.35, look.zoom + by * 0.6));
  if (Math.abs(lean.by) < 0.3) return;
  const to = lean.by < 0 ? lean.aim : id && PARTS.get(id)!.inside;
  lean.way = Math.sign(lean.by);
  lean.by = 0;
  if (!to) return;
  if (calm.matches) shell.travel(page(to));
  else {
    shell.dive(page(to));
    settle(d, true);
  }
}
/** Let go on the way, and the camera carries on in the direction it was last going. */
function settle(d: Director, on: boolean): void {
  clearTimeout(lean.timer);
  lean.timer = window.setTimeout(() => d.push(on ? 2 : -2), 450);
}
/** What scrolling in at this point of the window leads to. */
function ahead(d: Director, id: string | undefined, x: number, y: number): string | undefined {
  const hit = d.partAt(x, y), chain = hit ? outward(hit) : [], here = chain.indexOf(id ?? '');
  if (here > 0) return chain[here - 1];
  if (hit && here < 0) return hit;
  return id && within(id)[0];
}

const question = (name: string, text: string, open = false) => el('details', { open, name: 'question' }, el('summary', { textContent: name }), el('p', { textContent: text }));

export function partPage(shell: Shell, place: string): Room {
  const id = place.slice(5), p = PARTS.get(id)!, up = outward(p.inside).toReversed(), watch = STOPS.find((s) => s.id === p.watch);
  const out = () => !!shell.director() && shell.director()!.held === id;
  return {
    title: p.name, scene: p.scene ?? place, focus: p, ...explorer(shell, id),
    draw() {
      const { more } = p, kids = within(id), d = shell.director();
      const path = el('nav', { className: 'path', ariaLabel: 'Where this is' }, ...up.slice(-4).map((k) => button(PARTS.get(k)!.name, () => shell.travel(page(k)), 'plain')));
      const take = button(out() ? 'Put it back' : 'Take it out', () => {
        d!.hold(out() ? undefined : id, calm.matches);
        shell.redraw();
        document.getElementById('take')?.focus();
      }, 'go');
      take.id = 'take';
      return [
        ...(up.length ? [path] : []), ...say(p.says),
        ...(out() ? [el('p', { className: 'hint', textContent: 'Drag to turn it.' }), ...(more ? say(more.missing) : [])] : []),
        ...(reading.lens && p.software ? [el('p', { className: 'soft', textContent: p.software })] : []),
        el('div', { className: 'row' }, ...(d?.loose(id) ? [take] : []), ...(id === 'case' ? [button('Take it all apart', () => shell.travel('apart'), 'go')] : []), ...(watch ? [button('Watch it at work', () => shell.travel(watch.id), 'go')] : []), lens(shell)),
        ...(more ? [question('How it works', more.works[reading.depth], true), question('What it looks like', more.looks), question('What it talks to', more.talk), question('What software uses it for', p.software!), question('What if it were missing?', more.missing)] : []),
        ...(kids.length ? [el('h3', { textContent: id === 'desk' ? 'On it' : 'In it' }), names(shell, kids)] : []),
        ...(p.talks ? [el('h3', { textContent: 'Connected to' }), names(shell, p.talks)] : []),
        el('p', { className: 'hint tip', textContent: 'Scroll or pinch to go further in or back out. Choose anything to go to it.' }),
        el('div', { className: 'row' }, button('Every part', () => shell.travel('apart')), ...(reading.depth === 'expert' && p.claims.length ? [button('Sources for this part', () => showSources({ title: p.name, claims: p.claims }))] : [])),
      ];
    },
    drag(d, x, y) {
      if (!d.held) return false;
      d.turned.yaw += x * 0.009;
      d.turned.pitch = Math.max(-1.4, Math.min(1.4, d.turned.pitch + y * 0.007));
      return true;
    },
  };
}

export function apart(shell: Shell): Room {
  return {
    title: INSIDE, ...explorer(shell, undefined),
    draw: () => [
      ...say(reading.lens ? 'What the software keeps, and the part that holds it.' : 'The whole computer, taken apart. Choose a part to see it in its place.'),
      el('div', { className: 'row' }, button('Put it back together', () => shell.travel(page('case')), 'go'), lens(shell)),
      finder(shell.travel),
      ...GROUPS.flatMap((g) => {
        const list = [...PARTS].filter(([, p]) => p.group === g && (!reading.lens || p.holds));
        return list.length ? [el('h3', { textContent: g }), el('ul', { className: 'list' }, ...list.map(([k, p]) => el('li', {}, button(reading.lens ? p.holds! : p.name, () => shell.travel(page(k)), 'plain link'), ...(reading.lens ? [`: ${p.name.toLowerCase()}`] : []))))] : [];
      }),
    ],
  };
}
