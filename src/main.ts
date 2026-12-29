import '@fontsource/alegreya/latin-400.css';
import '@fontsource/alegreya/latin-500.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/sometype-mono/latin-500.css';
import '@fontsource/sometype-mono/latin-700.css';
import './style.css';
import type { Free } from './content/desk';
import { nameOf, PARTS, STOPS, type Stop } from './content/stops';
import { takeJourney } from './model/app';
import { conduction, SUPPLY } from './model/logic';
import { KEYS } from './model/system';
import { placeNames } from './names';
import type { Room } from './rooms';
import type { Gates } from './scene/gates';
import type { Director } from './scene/journey';
import type { Speaker } from './sound';
import { showSources } from './sources';
import { showRuler, Still } from './still';
import { $, button, calm, caption, DEPTHS, el, reading, saved, say } from './ui';

const root = document.documentElement, view = $<HTMLCanvasElement>('view');

// ---------------------------------------------------------------- Where we are, and the link that says so

type Theme = 'night' | 'afternoon';
/** `own` is what the page itself keeps in the link, such as the steps taken in the playground. */
const here = { place: 'desk', letter: 'a', theme: root.dataset.theme as Theme, spring: saved.get('season') === 'spring', own: '' };
const stopAt = (place = here.place) => STOPS.findIndex((s) => s.id === place);
/** The pages beyond the story. They arrive just after the first picture. */
const fetching = import('./rooms').catch(() => undefined);
let rooms: Awaited<typeof fetching>;
let room: Room | undefined;
/** A place that cannot be shown, because one of the site's own files did not arrive. */
let lost: string | undefined;

/** A moment and a view to restore, from a copied link. */
let wanted: { time?: number; look?: number[] } = {};
/** The light the link asks for. Spring is an afternoon too. */
const lightInLink = (): { theme?: Theme; spring?: boolean } => {
  const light = /\/(night|afternoon|spring)\b/.exec(location.hash)?.[1];
  return !light ? {} : light === 'night' ? { theme: light } : { theme: 'afternoon', spring: light === 'spring' };
};
/** A damaged link falls back to the start, one piece at a time. */
function readLink(): void {
  const [place, letter, , ...more] = location.hash.slice(1).split('/');
  here.place = stopAt(place) >= 0 || rooms?.has(place) ? place : 'desk';
  try {
    const key = decodeURIComponent(letter ?? '');
    if (KEYS.has(key)) here.letter = key;
  } catch {
    // A link cut off in the middle of a character keeps the letter there was.
  }
  const time = more.find((m) => /^t\d+(\.\d+)?$/.test(m)), look = more.find((m) => /^v(-?\d+(\.\d+)?,){2}-?\d+(\.\d+)?$/.test(m));
  wanted = { time: time ? Number(time.slice(1)) : undefined, look: look?.slice(1).split(',').map(Number) };
  here.own = more.find((m) => m !== time && m !== look) ?? '';
}
const link = (...more: string[]) => ['', encodeURIComponent(here.letter), here.spring && here.theme === 'afternoon' ? 'spring' : here.theme, here.own, ...more].filter((x, i) => !i || x).join('/').replace(/^/, `#${here.place}`);
/** `step` adds a page to the browser's history, so its Back button goes to the last place. */
const writeLink = (step = false) => history[step ? 'pushState' : 'replaceState']('ours', '', here.place === 'desk' ? location.pathname + location.search : link());
/** A link to exactly this: the place, the moment and the way the picture is turned. */
function exactLink(): string {
  const { look } = director?.stage ?? {}, turned = look && (look.yaw || look.pitch || look.zoom);
  return new URL(link(...(director?.span ? [`t${Math.max(0, Math.min(director.span, director.time)).toFixed(1)}`] : []), ...(turned ? [`v${[look.yaw, look.pitch, look.zoom].map((x) => x.toFixed(2))}`] : [])), location.href).href;
}

let director: Director | undefined;
let journey = takeJourney(here.letter);
/** Set when there is no 3D: redraws the whole story as a page. */
let drawFlat: (() => void) | undefined;

// ---------------------------------------------------------------- The caption

/** Simple, curious or expert. The choice holds for the whole site and is remembered. */
function depthRow(): HTMLElement {
  const row = el('div', { className: 'depths' }, ...DEPTHS.map((d) => {
    const b = button(d[0].toUpperCase() + d.slice(1), () => {
      reading.depth = d;
      saved.set('depth', d);
      if (drawFlat) return drawFlat();
      showCaption();
      caption.querySelector<HTMLElement>('.depths [aria-pressed="true"]')?.focus();
    }, 'plain');
    b.setAttribute('aria-pressed', String(d === reading.depth));
    return b;
  }));
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'How much to explain');
  return row;
}

/** Whether the keys on the page show numbers and signs. */
let signs = false;
function letterKeys(): HTMLElement {
  const box = el('div', { className: 'keys' });
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Choose a key');
  for (const row of signs ? ['1234567890', '-=[]\\', ';\'`,.'] : ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'])
    box.append(el('div', {}, ...[...row].map((c) => el('button', { type: 'button', textContent: c, ariaLabel: nameOf(c), onclick: () => begin(c) }))));
  box.append(Object.assign(button(signs ? 'Letters' : 'Numbers and signs', () => {
    signs = !signs;
    const next = letterKeys();
    box.replaceWith(next);
    next.querySelector<HTMLElement>('#signs')!.focus();
  }, 'plain link'), { id: 'signs' }));
  return box;
}

const BITS = { a: 'Your bit', b: 'Bit added', carry: 'Carry', store: 'Store' } as const;
type Bit = keyof typeof BITS;
const bits = Object.keys(BITS) as Bit[];
/** Switches for the bits that go into the gates. */
function gateSwitches(): HTMLElement {
  return el('div', { className: 'row bits' }, ...bits.map((k) => {
    const b = button(BITS[k], () => {
      const g = director?.exhibit<Gates>('gates');
      g?.set({ [k]: 1 - g.wires[k] });
    }, 'chip');
    b.dataset.bit = k;
    return b;
  }), el('p', { className: 'hint', id: 'sum', ariaLive: 'polite' }));
}
function readBits(): void {
  const out = document.getElementById('sum'), g = director?.exhibit<Gates>('gates');
  if (!out || !g) return;
  const w = g.wires;
  for (const k of bits) document.querySelector(`[data-bit="${k}"]`)!.setAttribute('aria-pressed', String(!!w[k]));
  const text = !g.settled ? 'The bits are still on their way through the gates.' : `${w.a} + ${w.b} + ${w.carry}: sum ${w.sum}, carry ${w.next}. The loop keeps ${w.bit}.`;
  if (out.textContent !== text) out.textContent = text;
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
  fold.hidden = here.place !== 'transistor';
  const label = el('label', {}, 'Voltage on the gate');
  label.htmlFor = 'volts';
  return el('div', { className: 'volts' }, label, el('span', { id: 'reading' }), slider, fold);
}

const PICK = 'Choose a name in the picture to see what that part is for.';
/** Scenes with a beginning and an end, which can be stopped, slowed and wound back. */
const PLAYS = ['key', 'system', 'code', 'processor', 'gates', 'transistor', 'atoms', 'heap', 'lens', 'cells', 'graphics'];

/** The words of one stop, at the chosen depth. */
const words = (s: Stop) => (reading.depth === 'simple' ? say(...s.simple(journey)) : say(...s.text(journey)));
const fine = (s: Stop) => (reading.depth === 'expert' ? [el('p', { className: 'fine', textContent: s.fine(journey) }), button(s.claims.length ? 'Sources for this stop' : 'All sources', () => showSources(s))] : []);

function storyBody(s: Stop, at: number): Node[] {
  const last = at === STOPS.length - 1, body: Node[] = [...words(s), el('p', { className: 'sr', textContent: `In the picture: ${s.picture(journey)}` })];
  if (s.id === 'desk') body.push(letterKeys());
  if (s.id === 'computer') body.push(el('p', { className: 'hint', id: 'part', ariaLive: 'polite', textContent: PICK }));
  if (s.id === 'transistor' || s.id === 'atoms') body.splice(1, 0, gateControls());
  if (s.id === 'gates') body.splice(1, 0, gateSwitches());
  body.push(...fine(s));
  if (at) {
    const nav = el('nav', { className: 'nav' });
    nav.setAttribute('aria-label', 'Journey');
    nav.append(
      button(last ? 'Press another key' : `Next: ${STOPS[at + 1].title.replace(/^(The|A|And|One|Eight|Back|Inside|Small|Thousands) /, (m) => m.toLowerCase())}`, () => travel(last ? 'desk' : STOPS[at + 1].id), 'go'),
      button('Back', () => travel(STOPS[at - 1].id), 'plain'), el('span', { className: 'count', textContent: `${at} of ${STOPS.length - 1}` }),
    );
    body.push(nav);
  }
  if (s.id === 'computer') body.push(button('Look around in here yourself', () => travel('part-case')));
  if (last || !at) body.push(el('div', { className: 'row' }, button('Take the computer apart yourself', () => travel('part-case')), button('Play with the stack and the heap', () => travel('playground'))));
  return body;
}

function reload(place: string): HTMLElement {
  return el('p', { className: 'hint', role: 'alert' }, 'Part of this site did not arrive, so this page is not complete. ', button('Load it again', () => {
    here.place = place;
    writeLink();
    location.reload();
  }));
}

function showCaption(): void {
  const at = stopAt(), s = STOPS[at], title = s?.title ?? room!.title, slow = s ? s.slow : room!.slow;
  document.body.dataset.stop = here.place;
  document.title = at ? `${title} | All the Way Down` : 'All the Way Down';
  caption.replaceChildren(el(at ? 'h2' : 'h1', { textContent: title, tabIndex: -1 }), ...(lost ? [reload(lost)] : []), ...(s ? storyBody(s, at) : room!.draw()), ...((s ? PLAYS.includes(s.id) : room!.plays) ? [timeRow()] : []), depthRow());
  readGate();
  caption.scrollTop = 0;
  $('slow').textContent = slow ? `Slow motion: ${slow} times slower than real life` : '';
  $('slow').classList.add('ahead');
}

// ---------------------------------------------------------------- Time

function timeRow(): HTMLElement {
  const slider = el('input', { type: 'range', id: 'time', min: '0', max: '1', step: '0.001', value: '0', ariaLabel: 'Moment in this scene' });
  slider.oninput = () => {
    if (!director?.span) return;
    director.pace = 0;
    director.scrub(Number(slider.value) * director.span);
  };
  const slower = button('Slower', () => {
    if (director) director.pace = director.pace === 0.25 ? 1 : 0.25;
  }, 'plain');
  slower.id = 'slower';
  return el('div', { className: 'time' }, Object.assign(button('Pause', playOrPause, 'plain'), { id: 'play' }), slider, slower);
}
function playOrPause(): void {
  if (!director?.span) return;
  if (director.pace && director.time < director.span) director.pace = 0;
  else {
    if (director.time >= director.span) director.replay(calm.matches);
    director.pace ||= 1;
  }
}
function showTime(d: Director): void {
  const play = document.getElementById('play');
  if (!play || !d.span) return;
  const slider = $<HTMLInputElement>('time'), text = d.time >= d.span ? 'Again' : d.pace ? 'Pause' : 'Play';
  if (play.textContent !== text) play.textContent = text;
  const at = String(Math.round(Math.max(0, Math.min(1, d.time / d.span)) * 1000) / 1000);
  if (slider.value !== at) {
    slider.value = at;
    slider.ariaValueText = `${Math.max(0, Math.min(d.span, d.time)).toFixed(1)} of ${d.span.toFixed(1)} seconds`;
  }
  $('slower').setAttribute('aria-pressed', String(d.pace === 0.25));
}

// ---------------------------------------------------------------- Moving around

function begin(letter: string): void {
  here.letter = letter;
  journey = takeJourney(letter);
  director?.setJourney(journey);
  // Before the words change size, so the picture starts from where it is.
  still?.approach(letter);
  travel(STOPS[1].id);
}

/** Go to a stop of the story or to another page. `by` moves the camera there in another way than a flight. */
function travel(to: string, { cut = false, step = true, own = '', by = undefined as (() => void) | undefined } = {}): void {
  lost = undefined;
  if (stopAt(to) < 0 && !rooms) return void fetching.then((r) => {
    if (r) {
      rooms = r;
      return travel(to, { cut, step, own });
    }
    lost = to;
    showCaption();
  });
  const was = here.place;
  here.place = to;
  here.own = own;
  part = undefined;
  room?.close?.();
  room = stopAt() < 0 ? rooms!.open(to, { get own() {
    return here.own;
  }, save: (text) => {
    here.own = text;
    writeLink();
  }, redraw: showCaption, travel: (place) => travel(place), dive, director: () => (director?.place === to && !still ? director : undefined) }) : undefined;
  writeLink(step && to !== was);
  if (drawFlat) {
    drawFlat();
    const section = caption.children[Math.max(0, stopAt())];
    section.scrollIntoView();
    section.querySelector<HTMLElement>('h1, h2')!.focus({ preventScroll: true });
    return;
  }
  showCaption();
  // The button that was pressed is gone, so continue from the new heading.
  caption.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true });
  fit();
  // While the still fades, the camera belongs to it. The flight starts when it has gone.
  if (!still) (by ?? fly)(cut);
}
/** Set off for a part and let the visitor's scrolling move the camera along. Scrolling back undoes it. */
function dive(to: string): void {
  const was = { ...here }, d = director!;
  travel(to, { by: () => d.dive(to, room!.scene ?? to, room!.focus, () => travel(was.place, { step: false, own: was.own, by: () => showCaption() })) });
}

/** Send the camera to where the words already are. Some places are still being built when the first picture appears. */
function fly(cut = false): void {
  const d = director!, to = here.place, scene = room?.scene ?? to;
  if (rooms) d.learn(rooms.PARTS);
  // Another choice may have been made while this one was being built.
  if (!d.has(scene)) {
    if (!broken) return void waiting.push(() => here.place === to && d.place !== to && fly(cut));
    lost = to;
    return showCaption();
  }
  d.pace = 1;
  d.go(scene, { cut, calm: calm.matches, place: to, focus: room?.focus });
  // What the page says may depend on what the picture can do.
  if (room) showCaption();
  room?.live?.(d);
  const { time, look } = wanted;
  wanted = {};
  if (look) [d.stage.look.yaw, d.stage.look.pitch, d.stage.look.zoom] = [limit(look[0], 0.55), limit(look[1], 0.3), limit(look[2], 0.7)];
  if (time !== undefined && d.span) landing = { time, place: to };
}
const waiting: (() => void)[] = [];
let broken = false;
const goOn = () => waiting.splice(0).forEach((f) => f());
/** A moment to stop at once the camera has arrived. */
let landing: { time: number; place: string } | undefined;

function showTheme(): void {
  root.dataset.theme = here.theme;
  $('theme').ariaLabel = here.theme === 'night' ? 'Switch to afternoon' : 'Switch to night';
  $('theme').replaceChildren(el('span', { textContent: 'Switch to ' }), here.theme === 'night' ? 'afternoon' : 'night');
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', here.theme === 'night' ? '#0b1220' : '#c79a62');
}
$('theme').onclick = () => {
  here.theme = here.theme === 'night' ? 'afternoon' : 'night';
  saved.set('theme', here.theme);
  showTheme();
  still?.place();
  if (here.place !== 'desk') writeLink();
};

// ---------------------------------------------------------------- The menu

const menu = $<HTMLDetailsElement>('menu');

let ears: Speaker | undefined, hearing = false;
function soundSwitch(): HTMLElement {
  const name = () => (hearing ? 'Turn the sound off' : 'Turn the sound on');
  const b = button(name(), () => {
    hearing = !hearing;
    // Browsers only allow sound that starts with a press like this one.
    ears ??= rooms!.speaker(new AudioContext());
    void ears.turn(hearing);
    b.textContent = name();
  }, 'plain');
  return b;
}
function fillMenu(): void {
  const go = (text: string, to: string) => button(text, () => {
    menu.open = false;
    travel(to);
  }, 'plain');
  const copy = button('Copy a link to this view', () => {
    const text = exactLink();
    navigator.clipboard?.writeText(text).then(() => (copy.textContent = 'Copied'), () => prompt('Copy this link:', text));
  }, 'plain');
  $('choices').replaceChildren(
    ...(rooms ? [rooms.finder((place) => {
      menu.open = false;
      travel(place);
    })] : []),
    go('Follow a key press', 'desk'), go('Look around the desk and the computer', 'part-desk'), go('Take the computer apart', 'apart'), go('Play with the stack and the heap', 'playground'), el('hr'),
    ...(rooms ? [el('p', { textContent: 'What happens when...' }), ...rooms.QUESTIONS.map((q) => go(q.menu, q.id)), el('hr')] : []),
    ...(director && rooms ? [soundSwitch(), ...(here.theme === 'afternoon' ? [button(here.spring ? 'Make it autumn' : 'Make it spring', () => {
      menu.open = false;
      here.spring = !here.spring;
      saved.set('season', here.spring ? 'spring' : 'autumn');
      if (here.place !== 'desk') writeLink();
    }, 'plain')] : []), el('hr')] : []),
    copy, button('Sources, and what is a model', () => {
      menu.open = false;
      showSources();
    }, 'plain'),
  );
}
menu.addEventListener('toggle', () => {
  if (!menu.open) $('choices').replaceChildren();
  else if (!$('choices').childElementCount) fillMenu();
});
addEventListener('pointerdown', (e) => !menu.contains(e.target as Node) && (menu.open = false));

addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary')!.focus();
  }
  if (e.ctrlKey || e.metaKey || e.altKey || $<HTMLDialogElement>('sources').open || menu.open) return;
  const at = stopAt(), typing = at === 0 || at === STOPS.length - 1;
  if (e.target instanceof HTMLInputElement) return;
  if (e.key === '/' && rooms) {
    e.preventDefault();
    menu.open = true;
    fillMenu();
    return document.getElementById('find')!.focus();
  }
  if (typing && KEYS.has(e.key.toLowerCase())) begin(e.key.toLowerCase());
  else if (e.key === ' ' && !(e.target as HTMLElement).closest('button, summary, a')) {
    e.preventDefault();
    playOrPause();
  } else if (e.key === 'ArrowRight' && at > 0 && at < STOPS.length - 1) travel(STOPS[at + 1].id);
  else if (e.key === 'ArrowLeft' && at > 0) travel(STOPS[at - 1].id);
});
addEventListener('hashchange', () => {
  const was = { ...here };
  readLink();
  if (here.letter !== was.letter) {
    journey = takeJourney(here.letter);
    director?.setJourney(journey);
  }
  const light = lightInLink();
  // Going back through the journey keeps the light as it is now; a link that was typed or pasted sets it.
  if (history.state !== 'ours') Object.assign(here, light);
  showTheme();
  if (here.place !== was.place || here.letter !== was.letter || here.own !== was.own || wanted.time !== undefined) travel(here.place, { step: false, own: here.own });
});

// ---------------------------------------------------------------- Fitting the picture around the words

/** A window this low, such as a phone on its side, gives its whole height to both the words and the picture. */
const SHORT = 560;
function clearing(): Free {
  const w = innerWidth, h = innerHeight, c = caption.getBoundingClientRect(), size = $('gauge').getBoundingClientRect();
  // The line about slow motion opens on arrival. Leave room for it from the start, so the picture stays where it is.
  const slow = $('slow'), opens = slow.scrollHeight - slow.offsetHeight + 8;
  if (c.width > w * 0.9) {
    const top = size.bottom + opens;
    // What a part is for may take a second line. That line covers the foot of the case, so the names stay where they are.
    const more = part ? $('part').offsetHeight - 23 : 0;
    return { x: 0.02, y: top / h, w: 0.96, h: Math.max(0.2, (c.top + more - top - 8) / h) };
  }
  if (h <= SHORT) {
    const left = c.right + 12, top = $('theme').getBoundingClientRect().bottom + 6;
    return { x: left / w, y: top / h, w: (w - left - 12) / w, h: (size.top - opens - top) / h };
  }
  const left = c.right + 24;
  // In a narrow window the size box would cover the foot of the picture.
  return { x: left / w, y: 0.075, w: (w - left - 74) / w, h: w < 1200 ? (size.top - opens) / h - 0.075 : 0.85 };
}
function fit(): void {
  if (director) director.resize(innerWidth, innerHeight, clearing());
  else still?.place();
}
addEventListener('resize', fit);
new ResizeObserver(fit).observe(caption);

// ---------------------------------------------------------------- Looking around

const held = new Map<number, { x: number; y: number }>();
/** Where the only finger or button went down, until it has moved too far to be a click. */
let press: { x: number; y: number } | undefined;
const free = () => (director && !still && room?.zoom && director.place === here.place ? director : undefined);
view.addEventListener('pointerdown', (e) => {
  view.setPointerCapture(e.pointerId);
  held.set(e.pointerId, { x: e.clientX, y: e.clientY });
  press = held.size === 1 ? { x: e.clientX, y: e.clientY } : undefined;
});
for (const n of ['pointerup', 'pointercancel'] as const) view.addEventListener(n, (e) => held.delete(e.pointerId));
view.addEventListener('pointerup', (e) => {
  const d = press && free(), hit = d && !d.stage.flying && !d.held && d.partAt(e.clientX, e.clientY);
  press = undefined;
  if (hit && `part-${hit}` !== here.place) travel(`part-${hit}`);
});
const limit = (v: number, by: number) => Math.max(-by, Math.min(by, v));
function zoom(by: number, x: number, y: number): void {
  if (!director) return;
  const d = free(), { look } = director.stage;
  if (d) room!.zoom!(d, by, x, y);
  else look.zoom = limit(look.zoom + by, 0.7);
}
view.addEventListener('pointermove', (e) => {
  const p = held.get(e.pointerId);
  if (!p) return point(e);
  if (!director) return;
  if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) press = undefined;
  const { look } = director.stage, x = e.clientX - p.x, y = e.clientY - p.y;
  const others = [...held.entries()].filter(([id]) => id !== e.pointerId);
  if (others.length) {
    const o = others[0][1];
    zoom(-Math.log(Math.hypot(e.clientX - o.x, e.clientY - o.y) / Math.max(1, Math.hypot(p.x - o.x, p.y - o.y))), (e.clientX + o.x) / 2, (e.clientY + o.y) / 2);
  } else if (!room?.drag?.(director, x, y)) {
    look.yaw = limit(look.yaw - x * 0.004, 0.55);
    look.pitch = limit(look.pitch + y * 0.003, 0.3);
    look.pitch = Math.max(look.pitch, DESKS.includes(here.place) ? -0.08 : -0.3);
  }
  held.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
/** From these places the camera would go through the desk. */
const DESKS = ['desk', 'return', 'part-desk'];
view.addEventListener('wheel', (e) => zoom(e.deltaY * (e.deltaMode ? 0.03 : 0.0012) * (e.ctrlKey ? 6 : 1), e.clientX, e.clientY), { passive: true });

/** The name of the part under the mouse. */
function point(e: PointerEvent): void {
  const d = e.pointerType === 'mouse' && free(), hit = d && !d.stage.flying && !d.held ? d.partAt(e.clientX, e.clientY) : undefined;
  const over = $('over'), text = hit && `part-${hit}` !== here.place && !document.querySelector(`#labels [data-id="${hit}"]`) ? rooms!.PARTS.get(hit)!.name : '';
  view.style.cursor = hit && `part-${hit}` !== here.place ? 'pointer' : '';
  over.textContent = text;
  over.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 190)}px, ${e.clientY + 18}px)`;
}
view.addEventListener('pointerleave', () => ($('over').textContent = ''));

let part: string | undefined;
function choosePart(id: string): void {
  part = part === id ? undefined : id;
  $('part').textContent = PARTS.find((x) => x.id === part)?.says ?? PICK;
  fit();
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

let still: Still | undefined;

// ---------------------------------------------------------------- Start

async function start(): Promise<void> {
  readLink();
  Object.assign(here, lightInLink());
  // A link to a page beyond the story has to wait for that page's words.
  if (/^#[a-z]/.test(location.hash) && stopAt(location.hash.slice(1).split('/')[0]) < 0) {
    rooms = await fetching;
    if (!rooms) lost = location.hash.slice(1).split('/')[0];
    readLink();
  }
  showTheme();
  journey = takeJourney(here.letter);
  still = new Still(clearing, () => here.theme);
  const { place, own } = here;
  if (stopAt() < 0) travel(place, { step: false, own });
  else showCaption();
  writeLink();
  still.place();
  void fetching.then((r) => (rooms ??= r));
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
    // The visitor may have chosen a letter, a place or the other light in the meantime.
    director = next;
    director.setJourney(journey);
    look.setThemeMix(here.theme === 'night' ? 0 : 1);
    fit();
    director.go(here.place === 'return' ? 'return' : 'desk', { cut: true });
    // Draw once unseen, so that anything new for this letter is ready too.
    director.frame(0);
    await director.stage.settle();
    still.handOver(director);
    // A handle for the screenshot scripts; left out of the built site.
    if (import.meta.env.DEV) Object.assign(window, { director, travel, begin, here, showTheme });
    run(look);
  } catch (e) {
    console.error(e);
    readFlat();
  }
}

function run(look: typeof import('./scene/look')): void {
  const d = director!;
  let last = performance.now(), touched = last, skip = false;
  let late = 0, frames = 0;
  for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'resize'] as const) addEventListener(n, () => (touched = performance.now()), { passive: true });
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    // The still shows autumn, so spring comes once it has gone.
    const goal = here.theme === 'night' ? 0 : 1, season = here.spring && !still ? 1 : 0, { t, spring } = look.theme, change = t !== goal || spring !== season;
    const busy = d.stage.flying || change || now - touched < 20_000;
    // Nobody is moving anything: draw half as often and let the machine cool down.
    if (!busy && (skip = !skip)) return;
    if (d.stage.behind) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    if (busy && !document.hidden) {
      frames++;
      if (now - last > 21) late++;
    }
    last = now;
    if (change) look.setThemeMix(...([[t, goal], [spring, season]].map(([is, to]) => (calm.matches ? to : to > is ? Math.min(1, is + dt / 2.4) : Math.max(0, is - dt / 2.4))) as [number, number]));
    still?.handOver(d, dt);
    if (landing && d.time >= 0 && !d.stage.flying) {
      if (landing.place === d.place) {
        d.pace = 0;
        d.scrub(landing.time);
      }
      landing = undefined;
    }
    // More than one frame in ten is late. Changing the size empties the canvas, so it has to come before this frame is drawn.
    if (late > 9) d.stage.soften();
    if (late > 9 || frames > 90) late = frames = 0;
    d.frame(dt);
    if (room?.names && d.place === here.place) placeNames(d, room.names(d), room.choose, room.picked);
    else placeNames(d, d.labels(), here.place === 'computer' ? choosePart : undefined, part);
    showRuler(d.stage.scaleOf * 0.1 * innerWidth);
    showTime(d);
    $('slow').classList.toggle('ahead', d.stage.flying || d.place !== here.place);
    readGate();
    readBits();
    if (d.place === here.place) room?.frame?.(d);
    if (hearing) ears!.hear({ metres: d.stage.scaleOf * 0.1 * innerWidth, day: t, spring, power: d.power, current: d.stop === 'transistor' || d.stop === 'atoms' ? conduction(d.now.volts) : 0, notes: d.notes, letter: here.letter }, dt);
  };
  requestAnimationFrame((n) => {
    last = n;
    frame(n);
    view.classList.add('ready');
    // The canvas fades in over the still in 0.6 seconds.
    setTimeout(() => {
      still?.remove();
      still = undefined;
      // Whoever pressed a letter or followed a link to another place travels there from the desk.
      if (d.place !== here.place || wanted.look) fly();
      if (Object.keys(early).length) {
        Object.assign(d.now, early);
        d.take(early);
      }
      d.more(goOn).then(() => root.setAttribute('data-complete', ''), (e) => {
        console.error(e);
        broken = true;
        goOn();
      });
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
  const draw = () => {
    if (room) return caption.replaceChildren(el('section', {}, el('h1', { textContent: room.title, tabIndex: -1 }), ...room.draw(), depthRow(), button('Follow a key press', () => travel('desk'))));
    caption.replaceChildren(...STOPS.map((s, i) => el('section', {},
      el('img', { src: `${import.meta.env.BASE_URL}stills/${s.id}-${here.theme}.jpg`, alt: s.picture(shown), loading: 'lazy', width: 1200, height: 750 }),
      el(i ? 'h2' : 'h1', { textContent: s.title, tabIndex: -1 }), ...words(s),
      ...(i ? [] : [letterKeys(), el('p', { className: 'hint', textContent: 'This device cannot show the 3D version, so the journey is told in pictures. They follow the letter a; the words follow the key you choose.' }), depthRow()]),
      ...(s.id === 'computer' ? [el('ul', {}, ...PARTS.map((p) => el('li', { textContent: `${p.name}: ${p.says}` })))] : []), ...fine(s))));
  };
  draw();
  const flip = $('theme').onclick!;
  $('theme').onclick = (e) => {
    flip.call($('theme'), e);
    draw();
  };
  drawFlat = draw;
  if (here.place !== 'desk') travel(here.place, { cut: true, step: false, own: here.own });
}

void start().then(() => root.setAttribute('data-ready', ''));
