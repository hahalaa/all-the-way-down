import '@fontsource/alegreya/latin-400.css';
import '@fontsource/alegreya/latin-500.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/sometype-mono/latin-500.css';
import '@fontsource/sometype-mono/latin-700.css';
import './style.css';
import { CLAIMS } from './content/claims';
import { nearestThing, readable } from './content/scale';
import { PARTS, STOPS, type Stop, type StopId } from './content/stops';
import { takeJourney } from './model/app';
import { conduction, SUPPLY } from './model/logic';
import type { Director } from './scene/journey';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const view = $<HTMLCanvasElement>('view'), caption = $('caption'), tags = $('labels');

// ---------------------------------------------------------------- Where we are, and the link that says so

type Theme = 'night' | 'afternoon';
const here = { stop: 0, letter: 'a', theme: root.dataset.theme as Theme };
/** A damaged link falls back to the start, one piece at a time. */
function readLink(): void {
  const [stop, letter] = location.hash.slice(1).split('/');
  here.stop = Math.max(0, STOPS.findIndex((s) => s.id === stop));
  if (/^[a-z]$/.test(letter ?? '')) here.letter = letter;
}
/** `step` adds a page to the browser's history, so its Back button goes to the last stop. */
const writeLink = (step = false) => {
  const link = here.stop ? `#${STOPS[here.stop].id}/${here.letter}/${here.theme}` : location.pathname + location.search;
  history[step ? 'pushState' : 'replaceState']('ours', '', link);
};

let director: Director | undefined;
let journey = takeJourney(here.letter);
/** Set when there is no 3D: redraws the whole story as a page. */
let drawFlat: (() => void) | undefined;

// ---------------------------------------------------------------- The caption

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  Object.assign(e, props);
  e.append(...kids);
  return e;
};

function finePrint(s: Stop): HTMLElement {
  const more = el('button', { type: 'button', className: 'link', textContent: s.claims.length ? 'Sources for this stop' : 'All sources', onclick: () => showSources(s) });
  return el('details', {}, el('summary', {}, 'The fine print'), el('p', {}, s.fine(journey)), more);
}

function letterKeys(): HTMLElement {
  const box = el('div', { className: 'keys' });
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Choose a letter');
  for (const row of ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'])
    box.append(el('div', {}, ...[...row].map((c) => el('button', { type: 'button', textContent: c, onclick: () => begin(c) }))));
  return box;
}

function gateControls(): HTMLElement {
  const slider = el('input', { type: 'range', id: 'volts', min: '0', max: String(SUPPLY), step: '0.01', value: '0' });
  slider.oninput = () => director?.take({ volts: Number(slider.value) });
  const fold = el('button', { type: 'button', className: 'plain link', id: 'fold' });
  fold.onclick = () => director?.take({ fold: (director.fold ?? director.now.fold) > 0.5 ? 0 : 1 });
  const label = el('label', {}, 'Voltage on the gate');
  label.htmlFor = 'volts';
  return el('div', { className: 'volts' }, label, el('span', { id: 'reading' }), slider, fold);
}

const PICK = 'Choose a name in the picture to see what that part is for.';

function showCaption(): void {
  const s = STOPS[here.stop], last = here.stop === STOPS.length - 1;
  document.body.dataset.stop = s.id;
  document.title = here.stop ? `${s.title} | All the Way Down` : 'All the Way Down';
  const body: Node[] = [el(here.stop ? 'h2' : 'h1', { textContent: s.title, tabIndex: -1 }), ...s.text(journey).map((t) => el('p', { textContent: t }))];
  body.push(el('p', { className: 'sr', textContent: `In the picture: ${s.picture(journey)}` }));
  if (s.id === 'desk') body.push(letterKeys());
  if (s.id === 'computer') body.push(el('p', { className: 'hint', id: 'part', ariaLive: 'polite', textContent: PICK }));
  if (s.id === 'transistor') body.splice(2, 0, gateControls());
  if (here.stop) {
    const nav = el('nav', { className: 'nav' });
    nav.setAttribute('aria-label', 'Journey');
    nav.append(el('button', { type: 'button', className: 'go', textContent: last ? 'Press another letter' : `Next: ${STOPS[here.stop + 1].title.replace(/^(The|A|One|Eight|Back|Inside) /, (m) => m.toLowerCase())}`, onclick: () => (last ? travel(0) : travel(here.stop + 1)) }));
    nav.append(el('button', { type: 'button', className: 'plain', textContent: 'Back', onclick: () => travel(here.stop - 1) }));
    nav.append(el('span', { className: 'count', textContent: `${here.stop} of ${STOPS.length - 1}` }));
    body.push(nav);
  }
  if (['key', 'system', 'processor', 'transistor', 'heap', 'lens', 'cells'].includes(s.id))
    body.push(el('button', { type: 'button', className: 'plain link', textContent: 'Watch this again', onclick: () => director?.replay() }));
  body.push(finePrint(s));
  caption.replaceChildren(...body);
  caption.scrollTop = 0;
  $('clock').textContent = s.time;
}

function showSources(s?: Stop): void {
  const d = $<HTMLDialogElement>('sources');
  const wanted = s?.claims.length ? new Set(s.claims) : undefined;
  const list = STOPS.filter((x) => x.claims.length && (!wanted || x === s)).map((x) => [
    el('h3', { textContent: x.title }),
    el('ul', {}, ...x.claims.map((id) => {
      const c = CLAIMS[id];
      return el('li', {}, `${c.says} `, ...c.sources.flatMap((r, i) => [i ? ', ' : '', el('a', { href: r.url, rel: 'noreferrer', target: '_blank', textContent: r.name })]), ` (checked ${c.checked})`);
    })),
  ]).flat();
  const title = el('h2', { id: 'sources-title', textContent: wanted ? `Sources: ${s!.title}` : 'Sources' });
  const all = el('button', { type: 'button', className: 'plain link', textContent: 'Every source on the site', onclick: () => showSources() });
  const about = el('p', { textContent: 'Working models: the notes app, its instructions, registers and memory, the heap, the page table, the choice of memory chip, the scheduler, and the adder built from transistors. Everything else is illustration.' });
  d.replaceChildren(title, ...(wanted ? [] : [about]), ...list, el('div', { className: 'nav' }, el('button', { type: 'button', className: 'go', textContent: 'Close', onclick: () => d.close() }), ...(wanted ? [all] : [])));
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}

// ---------------------------------------------------------------- Moving through the journey

function begin(letter: string): void {
  here.letter = letter;
  journey = takeJourney(letter);
  director?.setLetter(letter);
  travel(1);
}

function travel(to: number, cut = false, step = true): void {
  const was = here.stop;
  here.stop = Math.min(STOPS.length - 1, Math.max(0, to));
  part = undefined;
  writeLink(step && here.stop !== was);
  if (drawFlat) {
    drawFlat();
    const section = caption.children[here.stop];
    section.scrollIntoView();
    section.querySelector<HTMLElement>('h1, h2')!.focus({ preventScroll: true });
    return;
  }
  showCaption();
  // The button that was pressed is gone, so continue from the new heading.
  caption.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true });
  fit();
  director?.go(STOPS[here.stop].id as StopId, { cut, calm: calm.matches });
}

function showTheme(): void {
  root.dataset.theme = here.theme;
  $('theme').textContent = here.theme === 'night' ? 'Switch to afternoon' : 'Switch to night';
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', here.theme === 'night' ? '#0b1220' : '#c79a62');
}
$('theme').onclick = () => {
  here.theme = here.theme === 'night' ? 'afternoon' : 'night';
  try {
    localStorage.setItem('theme', here.theme);
  } catch { /* Private windows may refuse; the link still remembers. */ }
  showTheme();
  if (here.stop) writeLink();
};

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || $<HTMLDialogElement>('sources').open) return;
  const id = STOPS[here.stop].id, typing = id === 'desk' || id === 'return';
  if (typing && /^[a-z]$/i.test(e.key)) begin(e.key.toLowerCase());
  else if (e.target instanceof HTMLInputElement) return;
  else if (e.key === 'ArrowRight' && here.stop > 0) travel(here.stop + 1);
  else if (e.key === 'ArrowLeft') travel(here.stop - 1);
});
addEventListener('hashchange', () => {
  const was = here.letter, stop = here.stop;
  readLink();
  if (here.letter !== was) {
    journey = takeJourney(here.letter);
    director?.setLetter(here.letter);
  }
  const theme = /night|afternoon/.exec(location.hash)?.[0] as Theme | undefined;
  // Going back through the journey keeps the light as it is now; a link that was typed or pasted sets it.
  if (theme && history.state !== 'ours') here.theme = theme;
  showTheme();
  if (here.stop !== stop || here.letter !== was) travel(here.stop, false, false);
});

// ---------------------------------------------------------------- Fitting the picture around the words

/** A window this low, such as a phone on its side, gives its whole height to both the words and the picture. */
const SHORT = 560;
function fit(): void {
  if (!director) return;
  const w = innerWidth, h = innerHeight, c = caption.getBoundingClientRect();
  if (c.width > w * 0.9) {
    const top = $('gauge').getBoundingClientRect().bottom + 8;
    director.resize(w, h, { x: 0.02, y: top / h, w: 0.96, h: Math.max(0.2, (c.top - top - 8) / h) });
  } else if (h <= SHORT) {
    const left = c.right + 12, top = $('theme').getBoundingClientRect().bottom + 6;
    director.resize(w, h, { x: left / w, y: top / h, w: (w - left - 12) / w, h: ($('gauge').getBoundingClientRect().top - top - 8) / h });
  } else {
    const left = c.right + 24;
    director.resize(w, h, { x: left / w, y: 0.075, w: (w - left - 74) / w, h: 0.85 });
  }
}
addEventListener('resize', fit);
new ResizeObserver(fit).observe(caption);

// ---------------------------------------------------------------- Looking around

const held = new Map<number, { x: number; y: number }>();
view.addEventListener('pointerdown', (e) => {
  view.setPointerCapture(e.pointerId);
  held.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
for (const n of ['pointerup', 'pointercancel'] as const) view.addEventListener(n, (e) => held.delete(e.pointerId));
const limit = (v: number, by: number) => Math.max(-by, Math.min(by, v));
view.addEventListener('pointermove', (e) => {
  const p = held.get(e.pointerId);
  if (!p || !director) return;
  const { look } = director.stage;
  const others = [...held.entries()].filter(([id]) => id !== e.pointerId);
  if (others.length) {
    const o = others[0][1];
    look.zoom = limit(look.zoom - Math.log(Math.hypot(e.clientX - o.x, e.clientY - o.y) / Math.max(1, Math.hypot(p.x - o.x, p.y - o.y))), 0.7);
  } else {
    look.yaw = limit(look.yaw - (e.clientX - p.x) * 0.004, 0.55);
    look.pitch = limit(look.pitch + (e.clientY - p.y) * 0.003, 0.3);
    look.pitch = Math.max(look.pitch, here.stop === 0 || here.stop === STOPS.length - 1 ? -0.08 : -0.3);
  }
  held.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
view.addEventListener('wheel', (e) => {
  if (director) director.stage.look.zoom = limit(director.stage.look.zoom + e.deltaY * 0.0012, 0.7);
}, { passive: true });

// ---------------------------------------------------------------- Names pinned to parts

let part: string | undefined;
const shown = new Map<string, Tag>();
const NS = 'http://www.w3.org/2000/svg';
const lines = document.createElementNS(NS, 'svg');
tags.append(lines);

function choosePart(id: string): void {
  part = part === id ? undefined : id;
  const p = $('part');
  if (p) p.textContent = PARTS.find((x) => x.id === part)?.says ?? PICK;
  fit();
}

type Tag = { tag: HTMLElement; line: SVGLineElement; dot: SVGCircleElement };
function tagFor(l: { id: string; text: string }): Tag {
  const button = STOPS[here.stop].id === 'computer';
  const tag = button ? el('button', { type: 'button', className: 'tag', textContent: l.text, onclick: () => choosePart(l.id) }) : el('span', { className: 'tag', textContent: l.text });
  const line = document.createElementNS(NS, 'line'), dot = document.createElementNS(NS, 'circle');
  dot.setAttribute('r', '3.5');
  lines.append(line, dot);
  tags.append(tag);
  return { tag, line, dot };
}

function placeLabels(): void {
  const list = director!.stage.flying ? [] : director!.labels();
  const live = new Set(list.map((l) => l.id));
  for (const [id, s] of shown) if (!live.has(id)) {
    s.tag.remove();
    s.line.remove();
    s.dot.remove();
    shown.delete(id);
  }
  const c = caption.getBoundingClientRect(), g = $('gauge').getBoundingClientRect(), narrow = c.width > innerWidth * 0.9;
  const short = !narrow && innerHeight <= SHORT;
  const west = narrow ? 6 : c.right + 8, east = innerWidth - (narrow || short ? 6 : 70);
  const top = narrow ? g.bottom + 4 : short ? 56 : 80, bottom = (narrow ? c.top : short ? g.top : innerHeight - 20) - 4;
  const items = list.map((l) => {
    const s = shown.get(l.id) ?? tagFor(l);
    shown.set(l.id, s);
    if (s.tag instanceof HTMLButtonElement) s.tag.setAttribute('aria-pressed', String(part === l.id));
    const p = director!.stage.project(l.at), w = s.tag.offsetWidth, h = s.tag.offsetHeight;
    return { s, p: p ?? { x: -1, y: -1 }, w, h, x: 0, y: 0, side: 0 };
  });
  if ((narrow || short) && items.length > 4) {
    // In a small window the names stand in two columns at the edges, clear of the parts they point to.
    for (const side of [-1, 1]) {
      const column = items.filter((i) => (i.p.x < (west + east) / 2 ? -1 : 1) === side).sort((a, b) => a.p.y - b.p.y);
      let y = top;
      for (const i of column) {
        Object.assign(i, { side, x: side < 0 ? west : east - i.w, y: Math.max(y, i.p.y - i.h / 2) });
        y = i.y + i.h + 4;
      }
      y = bottom;
      for (const i of column.reverse()) {
        i.y = Math.min(i.y, y - i.h);
        y = i.y - 4;
      }
    }
  } else items.forEach((i, n) => {
    // Start just above the part and move up or down until nothing is in the way.
    const { p, w, h } = i, before = items.slice(0, n);
    i.x = Math.max(west, Math.min(east - w, p.x - w / 2));
    i.y = p.y - h - 26;
    const clash = () => i.y < top || i.y > bottom - h || before.some((b) => i.x < b.x + b.w + 6 && i.x + w + 6 > b.x && i.y < b.y + b.h + 5 && i.y + h + 5 > b.y)
      || (!narrow && !short && i.x + w > g.left - 6 && i.y + h > g.top - 6);
    for (let k = 0; clash() && k < 60; k++) i.y = p.y - h - 26 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 9 + (k % 2 ? h : 0);
  });
  for (const { s, p, w, h, x, y, side } of items) {
    const hide = p.x < 0 || p.x > innerWidth || p.y < 0 || p.y > innerHeight;
    for (const e of [s.tag, s.line, s.dot]) e.style.visibility = hide ? 'hidden' : 'visible';
    s.tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    const from = side ? { x: side < 0 ? x + w : x, y: y + h / 2 } : { x: x + w / 2, y: Math.max(y, Math.min(y + h, p.y)) };
    for (const [k, v] of Object.entries({ x1: from.x, y1: from.y, x2: p.x, y2: p.y })) s.line.setAttribute(k, v.toFixed(1));
    s.dot.setAttribute('cx', p.x.toFixed(1));
    s.dot.setAttribute('cy', p.y.toFixed(1));
  }
}

// ---------------------------------------------------------------- The two instruments

const marker = document.querySelector<HTMLElement>('#depth i')!;
let measured = '';
function readInstruments(): void {
  const metres = director!.stage.scaleOf * 0.1 * innerWidth;
  const depth = (Math.log10(2) - Math.log10(metres)) / 8;
  marker.style.top = `${Math.max(0, Math.min(1, depth)) * 100}%`;
  const text = readable(metres);
  if (text === measured) return;
  measured = text;
  const thing = nearestThing(metres);
  $('ruler').replaceChildren(el('span', { textContent: 'This view is ' }), `${text} wide`, el('span', { textContent: `. ${thing}` }));
}

function readGate(): void {
  const out = document.getElementById('reading');
  if (!out || !director) return;
  const { volts, fold } = director.now;
  const slider = $<HTMLInputElement>('volts');
  if (document.activeElement !== slider || director.volts === undefined) slider.value = String(volts);
  $('fold').textContent = (director.fold ?? fold) > 0.5 ? 'Unfold it flat' : 'Fold it into a fin';
  const on = conduction(volts);
  const text = `${volts.toFixed(2)} V, ${on > 0.5 ? 'on' : on > 0.02 ? 'opening' : 'off'}`;
  if (text === out.textContent) return;
  out.textContent = slider.ariaValueText = text;
}

// ---------------------------------------------------------------- Start

async function start(): Promise<void> {
  readLink();
  showTheme();
  journey = takeJourney(here.letter);
  showCaption();
  writeLink();
  try {
    const [{ Director }, look] = await Promise.all([
      import('./scene/journey'), import('./scene/look'),
      ...['400 20px Alegreya', '500 20px Alegreya', '500 20px "Alegreya Sans"', '500 20px "Sometype Mono"', '700 20px "Sometype Mono"', '700 20px "Alegreya Sans"'].map((f) => document.fonts.load(f)),
    ]);
    const small = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
    look.setThemeMix(here.theme === 'night' ? 0 : 1);
    director = new Director(view, small ? { pixels: 1.5, fine: false } : { pixels: 1.3, fine: true });
    director.setLetter(here.letter);
    fit();
    director.go(STOPS[here.stop].id, { cut: true, calm: calm.matches });
    // A handle for the screenshot scripts; left out of the built site.
    if (import.meta.env.DEV) Object.assign(window, { director, travel, begin, here, showTheme, look });
    run(look);
    void warmUp(director);
  } catch (e) {
    console.error(e);
    readFlat();
  }
}

let ready = false;
/** While the visitor reads the first caption, get the other places ready one at a time. */
async function warmUp(d: Director): Promise<void> {
  await d.stage.compile();
  for (const s of STOPS.slice(1, -1)) {
    await new Promise((r) => setTimeout(r, 60));
    if (d.stage.flying) break;
    d.warm(s.id);
  }
  ready = true;
}

function run(look: typeof import('./scene/look')): void {
  let last = performance.now(), touched = last, skip = false;
  const slow: number[] = [];
  for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const) addEventListener(n, () => (touched = performance.now()), { passive: true });
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const goal = here.theme === 'night' ? 0 : 1, t = look.theme.t;
    const busy = director!.stage.flying || t !== goal || now - touched < 20_000;
    // Nobody is moving anything: draw half as often and let the machine cool down.
    if (!busy && (skip = !skip)) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    if (busy && ready && !document.hidden) slow.push(now - last);
    last = now;
    if (t !== goal) look.setThemeMix(calm.matches ? goal : goal > t ? Math.min(1, t + dt / 2.4) : Math.max(0, t - dt / 2.4));
    director!.frame(dt);
    placeLabels();
    readInstruments();
    readGate();
    if (slow.length > 90) {
      slow.sort((a, b) => a - b);
      // More than one frame in ten is late.
      if (slow[82] > 21) director!.stage.soften();
      slow.length = 0;
    }
  };
  requestAnimationFrame((n) => {
    last = n;
    frame(n);
    view.classList.add('ready');
  });
  view.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    // The link holds the exact place, so starting again brings the visitor straight back.
    setTimeout(() => location.reload(), 400);
  });
}

/** No 3D here, so tell the whole story as an illustrated page. */
function readFlat(): void {
  root.classList.add('flat');
  view.remove();
  // The stills were taken once, with one letter.
  const shown = takeJourney('a');
  const draw = () => caption.replaceChildren(...STOPS.map((s, i) => el('section', {},
    el('img', { src: `${import.meta.env.BASE_URL}stills/${s.id}-${here.theme}.jpg`, alt: s.picture(shown), loading: 'lazy', width: 1200, height: 750 }),
    el(i ? 'h2' : 'h1', { textContent: s.title, tabIndex: -1 }), ...s.text(journey).map((t) => el('p', { textContent: t })),
    ...(i ? [] : [letterKeys(), el('p', { className: 'hint', textContent: 'This device cannot show the 3D version, so the journey is told in pictures. They follow the letter a; the words follow the letter you choose.' })]),
    ...(s.id === 'computer' ? [el('ul', {}, ...PARTS.map((p) => el('li', { textContent: `${p.name}: ${p.says}` })))] : []), finePrint(s))));
  draw();
  const flip = $('theme').onclick!;
  $('theme').onclick = (e) => {
    flip.call($('theme'), e);
    draw();
  };
  drawFlat = draw;
  if (here.stop) travel(here.stop, true, false);
}

void start().then(() => root.setAttribute('data-ready', ''));
