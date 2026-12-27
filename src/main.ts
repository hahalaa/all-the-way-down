import '@fontsource/alegreya/latin-400.css';
import '@fontsource/alegreya/latin-500.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/sometype-mono/latin-500.css';
import '@fontsource/sometype-mono/latin-700.css';
import './style.css';
import { CLAIMS } from './content/claims';
import { shapeOf, STILL, unitIn, type Free } from './content/desk';
import { nearestThing, readable } from './content/scale';
import { PARTS, STOPS, type Stop, type StopId } from './content/stops';
import { takeJourney } from './model/app';
import { conduction, SUPPLY } from './model/logic';
import { arrange, boxOf, cost, joint, type Box, type Field, type Named, type Point } from './labels';
import type { Vector3 } from 'three';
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

/** What the visitor does to the switch before the live scene is there to answer. */
let early: { volts?: number; fold?: number } = {};
const gate = () => still || !director ? { volts: 0, fold: 0, ...early } : { ...director.now, fold: director.fold ?? director.now.fold };
function work(c: typeof early): void {
  if (still || !director) Object.assign(early, c);
  else director.take(c);
  readGate();
}

function gateControls(): HTMLElement {
  early = {};
  const slider = el('input', { type: 'range', id: 'volts', min: '0', max: String(SUPPLY), step: '0.01', value: '0' });
  slider.oninput = () => work({ volts: Number(slider.value) });
  const fold = el('button', { type: 'button', className: 'plain link', id: 'fold' });
  fold.onclick = () => work({ fold: gate().fold > 0.5 ? 0 : 1 });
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
  readGate();
  caption.scrollTop = 0;
  $('slow').textContent = s.slow ? `Slow motion: ${s.slow} times slower than real life` : '';
  // Shown on arrival. Until then it takes up its room, so the plate does not grow.
  $('slow').classList.add('ahead');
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
  d.replaceChildren(el('button', { type: 'button', className: 'shut', ariaLabel: 'Close sources', textContent: '\u00d7', onclick: () => d.close() }), title, ...(wanted ? [] : [about]), ...list, el('div', { className: 'nav' }, el('button', { type: 'button', className: 'go', textContent: 'Close', onclick: () => d.close() }), ...(wanted ? [all] : [])));
  // The area around the popup belongs to the popup too, so tell them apart by position.
  d.onclick = (e) => {
    const r = d.getBoundingClientRect();
    if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
  };
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}

// ---------------------------------------------------------------- Moving through the journey

function begin(letter: string): void {
  here.letter = letter;
  journey = takeJourney(letter);
  director?.setLetter(letter);
  // Before the words change size, so the picture starts from where it is.
  still?.approach(letter);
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
  // While the still fades, the camera belongs to it. The flight starts when it has gone.
  if (!still) director?.go(STOPS[here.stop].id as StopId, { cut, calm: calm.matches });
}

function showTheme(): void {
  root.dataset.theme = here.theme;
  $('theme').textContent = here.theme === 'night' ? 'Switch to afternoon' : 'Switch to night';
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', here.theme === 'night' ? '#0b1220' : '#c79a62');
}
$('theme').onclick = () => {
  here.theme = here.theme === 'night' ? 'afternoon' : 'night';
  try {
    localStorage.setItem('all-the-way-down:theme', here.theme);
  } catch { /* Private windows may refuse; the link still remembers. */ }
  showTheme();
  still?.place();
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
function clearing(): Free {
  const w = innerWidth, h = innerHeight, c = caption.getBoundingClientRect();
  if (c.width > w * 0.9) {
    const top = $('gauge').getBoundingClientRect().bottom + 8;
    // What a part is for may take a second line. That line covers the foot of the case, so the names stay where they are.
    const more = part ? $('part').offsetHeight - 23 : 0;
    return { x: 0.02, y: top / h, w: 0.96, h: Math.max(0.2, (c.top + more - top - 8) / h) };
  }
  if (h <= SHORT) {
    const left = c.right + 12, top = $('theme').getBoundingClientRect().bottom + 6;
    return { x: left / w, y: top / h, w: (w - left - 12) / w, h: ($('gauge').getBoundingClientRect().top - top - 8) / h };
  }
  const left = c.right + 24;
  return { x: left / w, y: 0.075, w: (w - left - 74) / w, h: 0.85 };
}
function fit(): void {
  if (director) director.resize(innerWidth, innerHeight, clearing());
  else still?.place();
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

/** `at` is the middle of the name, measured from its dot; `goal` is where it is heading. */
type Tag = { tag: HTMLElement; marks: SVGElement[]; at: Point; goal: Point };
function tagFor(l: { id: string; text: string }): Tag {
  const button = STOPS[here.stop].id === 'computer';
  const tag = button ? el('button', { type: 'button', className: 'tag', textContent: l.text, onclick: () => choosePart(l.id) }) : el('span', { className: 'tag', textContent: l.text });
  // A light line inside a dark one, so that it shows on any background.
  const marks = ['line', 'line', 'circle'].map((kind) => document.createElementNS(NS, kind));
  marks[0].classList.add('edge');
  marks[2].setAttribute('r', '4');
  lines.append(...marks);
  tags.append(tag);
  return { tag, marks, at: { x: 0, y: 0 }, goal: { x: NaN, y: 0 } };
}

/** The names now showing, with how bad their places were when chosen. */
let chosen = { key: '', cost: 0 };
function placeLabels(): void {
  const { stage } = director!, list = stage.flying ? [] : director!.labels();
  const live = new Set(list.map((l) => l.id));
  for (const [id, s] of shown) if (!live.has(id)) {
    for (const e of [s.tag, ...s.marks]) {
      e.classList.add('gone');
      setTimeout(() => e.remove(), 200);
    }
    shown.delete(id);
  }
  if (!list.length) return void (chosen.key = '');
  const around = (corners: Vector3[]): Box => {
    const at = corners.map((c) => stage.project(c) ?? { x: -1, y: -1 }), x = at.map((p) => p.x), y = at.map((p) => p.y);
    return { x: Math.min(...x), y: Math.min(...y), w: Math.max(...x) - Math.min(...x), h: Math.max(...y) - Math.min(...y) };
  };
  const c = caption.getBoundingClientRect(), below = c.width > innerWidth * 0.9, west = below ? 6 : c.right + 8;
  const field: Field = {
    inside: { x: west, y: 6, w: innerWidth - west - 6, h: (below ? c.top : innerHeight) - 12 },
    taken: [...['name', 'theme', 'gauge', 'depth'].map((id) => $(id).getBoundingClientRect()).filter((r) => r.width).map((r) => ({ x: r.x - 6, y: r.y - 6, w: r.width + 12, h: r.height + 12 })), ...director!.uncovered().map(around)],
  };
  const tagged = list.map((l) => shown.get(l.id) ?? shown.set(l.id, tagFor(l)).get(l.id)!);
  const names: Named[] = list.map((l, i) => ({ dot: stage.project(l.at) ?? { x: -99, y: -99 }, w: tagged[i].tag.offsetWidth, h: tagged[i].tag.offsetHeight, part: l.part.map(around) }));
  const total = () => names.reduce((sum, _, i) => sum + cost(names, tagged.map((s) => s.goal), i, field), 0);
  // Names keep their places while the view drifts, and look for new ones only when something gets in the way.
  const key = [...live, innerWidth, innerHeight, Math.round(c.top)].join();
  if (key !== chosen.key || total() > chosen.cost + 60) {
    arrange(names, field).forEach((spot, i) => (tagged[i].goal = spot));
    chosen = { key, cost: total() };
  }
  tagged.forEach((s, i) => {
    const { dot } = names[i], ease = calm.matches || !s.at.x && !s.at.y ? 1 : 0.16;
    s.at = { x: s.at.x + (s.goal.x - s.at.x) * ease, y: s.at.y + (s.goal.y - s.at.y) * ease };
    if (s.tag instanceof HTMLButtonElement) s.tag.setAttribute('aria-pressed', String(part === list[i].id));
    // On its way to a new place a name must not pass over its own dot.
    const near = joint(boxOf(names[i], s.at), dot);
    if (Math.hypot(near.x - dot.x, near.y - dot.y) < 6) s.at = s.goal;
    const box = boxOf(names[i], s.at), from = joint(box, dot);
    const hide = dot.x < 0 || dot.x > innerWidth || dot.y < 0 || dot.y > innerHeight;
    for (const e of [s.tag, ...s.marks]) e.style.visibility = hide ? 'hidden' : 'visible';
    s.tag.style.transform = `translate(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px)`;
    for (const [k, v] of Object.entries({ x1: from.x, y1: from.y, x2: dot.x, y2: dot.y, cx: dot.x, cy: dot.y })) for (const m of s.marks) m.setAttribute(k, v.toFixed(1));
  });
}

// ---------------------------------------------------------------- The size comparison

const marker = document.querySelector<HTMLElement>('#depth i')!;
let measured = '';
function showRuler(metres: number): void {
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
  if (!out) return;
  const { volts, fold } = gate();
  const slider = $<HTMLInputElement>('volts');
  if (document.activeElement !== slider || !still && director?.volts === undefined) slider.value = String(volts);
  $('fold').textContent = fold > 0.5 ? 'Unfold it flat' : 'Fold it into a fin';
  const on = conduction(volts);
  const text = `${volts.toFixed(2)} V, ${on > 0.5 ? 'on' : on > 0.02 ? 'opening' : 'off'}`;
  if (text === out.textContent) return;
  out.textContent = slider.ariaValueText = text;
}

// ---------------------------------------------------------------- The still picture, until the live one is ready

/** Stands in for the live scene and hands over to it from the same camera, so the change cannot be seen. */
class Still {
  private box = el('div', { id: 'still', ariaHidden: 'true' });
  private img = el('img', { alt: '', decoding: 'async' });
  /** Set once a letter has been pressed. The camera moves in, so the picture no longer follows the window. */
  private moving = false;
  constructor() {
    // Nothing shows before the picture is there to fade in.
    this.img.onload = () => this.box.classList.add('in');
    this.box.append(this.img);
    view.before(this.box);
  }
  private get shape() {
    return shapeOf(innerWidth, innerHeight, clearing());
  }
  place(): void {
    const { box, img, shape } = this, s = STILL[shape], src = `${import.meta.env.BASE_URL}desk/${shape}-${here.theme}.webp`;
    if (img.getAttribute('src') !== src) img.src = src;
    if (this.moving) return;
    const free = clearing(), unit = unitIn(innerWidth, innerHeight, free, shape), k = unit / s.unit;
    showRuler((innerWidth / unit) * 0.1);
    Object.assign(img, { width: s.w, height: s.h });
    box.style.transform = `translate(${(free.x + free.w / 2) * innerWidth - s.x * k}px, ${(free.y + free.h / 2) * innerHeight - s.y * k}px) scale(${k})`;
  }
  /** The key lights up and the camera starts towards it. */
  approach(letter: string): void {
    const s = STILL[this.shape], [x, y] = s.keys[letter], tap = el('i');
    this.box.querySelector('i')?.remove();
    Object.assign(tap.style, { left: `${x}px`, top: `${y}px` });
    this.box.append(tap);
    if (calm.matches) return;
    const now = this.now(), free = clearing(), zoom = now.a * (this.moving ? 1.15 : 2.1);
    // The key ends up most of the way to the middle of the clear part of the window.
    const to = (a: number, b: number) => a + (b - a) * 0.7;
    const cx = to(now.e + x * now.a, (free.x + free.w / 2) * innerWidth), cy = to(now.f + y * now.a, (free.y + free.h / 2) * innerHeight);
    this.moving = true;
    this.box.classList.add('moving');
    this.box.style.transform = `translate(${cx - x * zoom}px, ${cy - y * zoom}px) scale(${zoom})`;
    this.measure();
  }
  /** Keep the ruler true while the camera moves in. */
  private measure(): void {
    if (still !== this || director) return;
    showRuler((innerWidth / (this.now().a * STILL[this.shape].unit)) * 0.1);
    requestAnimationFrame(() => this.measure());
  }
  private now(): DOMMatrix {
    return new DOMMatrix(getComputedStyle(this.box).transform);
  }
  /** Put the live camera where this picture is now. Called for every frame while the picture fades out over it, `dt` seconds apart. */
  handOver(d: Director, dt = 0): void {
    const s = STILL[this.shape], m = this.now(), free = clearing();
    d.stage.replaceStill(s.from, m.a * s.unit, m.e + s.x * m.a - (free.x + free.w / 2) * innerWidth, m.f + s.y * m.a - (free.y + free.h / 2) * innerHeight, dt);
  }
  remove(): void {
    this.box.remove();
  }
}
let still: Still | undefined;

// ---------------------------------------------------------------- Start

async function start(): Promise<void> {
  readLink();
  showTheme();
  journey = takeJourney(here.letter);
  showCaption();
  writeLink();
  still = new Still();
  still.place();
  try {
    const [{ Director }, look] = await Promise.all([
      import('./scene/journey'), import('./scene/look'),
      ...['400 20px Alegreya', '500 20px Alegreya', '500 20px "Alegreya Sans"', '500 20px "Sometype Mono"', '700 20px "Sometype Mono"', '700 20px "Alegreya Sans"'].map((f) => document.fonts.load(f)),
    ]);
    const small = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
    look.setThemeMix(here.theme === 'night' ? 0 : 1);
    const next = await Director.build(view, small ? { pixels: 1.5, fine: false } : { pixels: 1.1, fine: true });
    next.resize(innerWidth, innerHeight, clearing());
    next.go('desk', { cut: true });
    await next.prepare();
    // The visitor may have chosen a letter, a stop or the other light in the meantime.
    director = next;
    director.setLetter(here.letter);
    look.setThemeMix(here.theme === 'night' ? 0 : 1);
    fit();
    director.go(STOPS[here.stop].id === 'return' ? 'return' : 'desk', { cut: true });
    // Draw once unseen, so that anything new for this letter is ready too.
    director.frame(0);
    await director.stage.settle();
    still.handOver(director);
    // A handle for the screenshot scripts; left out of the built site.
    if (import.meta.env.DEV) Object.assign(window, { director, travel, begin, here, showTheme, look });
    run(look);
  } catch (e) {
    console.error(e);
    readFlat();
  }
}

function run(look: typeof import('./scene/look')): void {
  let last = performance.now(), touched = last, skip = false;
  let late = 0, frames = 0;
  for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const) addEventListener(n, () => (touched = performance.now()), { passive: true });
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const goal = here.theme === 'night' ? 0 : 1, t = look.theme.t;
    const busy = director!.stage.flying || t !== goal || now - touched < 20_000;
    // Nobody is moving anything: draw half as often and let the machine cool down.
    if (!busy && (skip = !skip)) return;
    if (director!.stage.behind) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    if (busy && !document.hidden) {
      frames++;
      if (now - last > 21) late++;
    }
    last = now;
    if (t !== goal) look.setThemeMix(calm.matches ? goal : goal > t ? Math.min(1, t + dt / 2.4) : Math.max(0, t - dt / 2.4));
    still?.handOver(director!, dt);
    director!.frame(dt);
    placeLabels();
    showRuler(director!.stage.scaleOf * 0.1 * innerWidth);
    $('slow').classList.toggle('ahead', director!.stage.flying || director!.stop !== STOPS[here.stop].id);
    readGate();
    // More than one frame in ten is late.
    if (late > 9) director!.stage.soften();
    if (late > 9 || frames > 90) late = frames = 0;
  };
  requestAnimationFrame((n) => {
    last = n;
    frame(n);
    view.classList.add('ready');
    // The canvas fades in over the still in 0.6 seconds.
    setTimeout(() => {
      still?.remove();
      still = undefined;
      // Whoever pressed a letter or followed a link to a later stop travels there from the desk.
      const { id } = STOPS[here.stop];
      if (director!.stop !== id) director!.go(id, { calm: calm.matches });
      if (Object.keys(early).length) {
        Object.assign(director!.now, early);
        director!.take(early);
      }
    }, 700);
  });
  view.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    // The link holds the exact place, so starting again brings the visitor straight back.
    setTimeout(() => location.reload(), 400);
  });
}

/** No 3D here, so tell the whole story as an illustrated page. */
function readFlat(): void {
  still?.remove();
  still = undefined;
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
