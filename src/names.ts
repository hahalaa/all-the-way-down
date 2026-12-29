/** The names pinned to parts of the picture, with a line from each to its dot. */
import type { Vector3 } from 'three';
import { arrange, boxOf, cost, joint, type Box, type Field, type Named, type Point } from './labels';
import type { Label } from './scene/exhibit';
import type { Director } from './scene/journey';
import { $, calm, caption, el } from './ui';

const tags = $('labels');
const shown = new Map<string, Tag>();
const NS = 'http://www.w3.org/2000/svg';
const lines = document.createElementNS(NS, 'svg');
tags.append(lines);

/** `at` is the middle of the name, measured from its dot; `goal` is where it is heading. */
type Tag = { tag: HTMLElement; marks: SVGElement[]; at: Point; goal: Point };
function tagFor(l: { id: string; text: string }, choose?: (id: string) => void): Tag {
  const tag = choose ? el('button', { type: 'button', className: 'tag', textContent: l.text, onclick: () => choose(l.id) }) : el('span', { className: 'tag', textContent: l.text });
  tag.dataset.id = l.id;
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
/** Put the names in the window. `choose` makes them buttons, and `picked` is the one that is chosen. */
export function placeNames(director: Director, labels: Label[], choose?: (id: string) => void, picked?: string): void {
  const { stage } = director, list = stage.flying ? [] : labels;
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
  const controls = ['name', 'menu', 'theme', 'gauge', 'depth'].map((id) => $(id).getBoundingClientRect()).filter((r) => r.width);
  const field: Field = {
    inside: { x: west, y: 6, w: innerWidth - west - 6, h: (below ? c.top : innerHeight) - 12 },
    taken: [...controls.map((r) => ({ x: r.x - 6, y: r.y - 6, w: r.width + 12, h: r.height + 12 })), ...director.uncovered().map(around)],
  };
  const tagged = list.map((l) => shown.get(l.id) ?? shown.set(l.id, tagFor(l, choose)).get(l.id)!);
  for (const [i, { tag }] of tagged.entries()) if (tag.textContent !== list[i].text) tag.textContent = list[i].text;
  const names: Named[] = list.map((l, i) => ({ dot: stage.project(l.at) ?? { x: -99, y: -99 }, w: tagged[i].tag.offsetWidth, h: tagged[i].tag.offsetHeight, part: l.part.map(around) }));
  const total = () => names.reduce((sum, _, i) => sum + cost(names, tagged.map((s) => s.goal), i, field), 0);
  // Names keep their places while the view drifts, and look for new ones only when something gets in the way.
  const key = [...live, list.map((l) => l.text), innerWidth, innerHeight, Math.round(c.top)].join();
  if (key !== chosen.key || total() > chosen.cost + 60) {
    arrange(names, field).forEach((spot, i) => (tagged[i].goal = spot));
    chosen = { key, cost: total() };
  }
  tagged.forEach((s, i) => {
    const { dot } = names[i], ease = calm.matches || !s.at.x && !s.at.y ? 1 : 0.16;
    s.at = { x: s.at.x + (s.goal.x - s.at.x) * ease, y: s.at.y + (s.goal.y - s.at.y) * ease };
    if (s.tag instanceof HTMLButtonElement) s.tag.setAttribute('aria-pressed', String(picked === list[i].id));
    // On its way to a new place a name must not pass over its own dot.
    const near = joint(boxOf(names[i], s.at), dot);
    if (Math.hypot(near.x - dot.x, near.y - dot.y) < 6) s.at = s.goal;
    const box = boxOf(names[i], s.at), from = joint(box, dot);
    const hide = dot.x < 0 || dot.x > innerWidth || dot.y < 0 || dot.y > innerHeight || controls.some((r) => dot.x > r.left && dot.x < r.right && dot.y > r.top && dot.y < r.bottom);
    for (const e of [s.tag, ...s.marks]) e.style.visibility = hide ? 'hidden' : 'visible';
    s.tag.style.transform = `translate(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px)`;
    for (const [k, v] of Object.entries({ x1: from.x, y1: from.y, x2: dot.x, y2: dot.y, cx: dot.x, cy: dot.y })) for (const m of s.marks) m.setAttribute(k, v.toFixed(1));
  });
}
