/**
 * One bit of the adder and the loop that keeps its answer: thirteen NAND gates of four transistors each. Units are 10 nm, as in the world
 * of the single transistor, and the camera falls from one into the other. Which wire is on comes from the working model.
 */
import * as THREE from 'three';
import { dataColor, letterColor, mats, mix, onTheme, printed, uniformPair } from './look';
import { bake, box, canvas, copies, corners, mesh, put, rod, SANS, sheet, unitBox, type Spot } from './kit';
import { Tiles } from './paper';
import { paint, smallWorld } from './small';
import type { Exhibit } from './exhibit';
import type { Site } from './more';
import { addBits, CIRCUIT, GATES, settle, still, tick, type Gate, type Wire, type Wires } from '../model/logic';

type P = [number, number];
/** One square of the plan below. Real cells are packed several times closer; these are spread out so that every wire can be followed. */
const U = 18, W = 1.3, H = 1.04, IN = W / 2, PIN = 0.22, OUT = W / 2 + 0.16;
const AT: Record<Gate, P> = {
  n1: [2.2, 4.6], n2: [4.7, 5.5], n3: [4.7, 3.7], half: [7.2, 4.6], n5: [2.2, 0], n6: [4.7, 0.9], n7: [4.7, -0.9], sum: [7.2, 0], next: [8.9, 2.3],
  set: [3.4, -3.5], reset: [3.4, -5.3], bit: [6.4, -3.5], back: [6.4, -5.3],
};
const ENDS = { a: [0, 5.4], b: [0, 3.8], carry: [0, -0.9], store: [0, -4.4], sum: [10.6, 0], next: [10.6, 2.3], bit: [10.6, -3.5] } as const;
const NAMES: Record<keyof typeof ENDS, string> = { a: 'your bit', b: 'added', carry: 'carry', store: 'store', sum: 'sum', next: 'carry', bit: 'kept' };
const TILES = Object.keys(ENDS) as (keyof typeof ENDS)[];
const into = (g: Gate, pin: 0 | 1): P => [AT[g][0] - IN, AT[g][1] + (pin ? -PIN : PIN)];
const from = (g: Gate): P => [AT[g][0] + OUT, AT[g][1]];
/** Every wire as straight runs that only turn at right angles. Runs across and runs up lie in two layers, as they do on a chip. */
const ROUTES: Record<Wire, P[][]> = {
  a: [[[0.4, 5.4], [1.1, 5.4], [1.1, 4.82], into('n1', 0)], [[1.1, 5.4], [1.1, 5.72], into('n2', 0)]],
  b: [[[0.4, 3.8], [1.1, 3.8], [1.1, 4.38], into('n1', 1)], [[1.1, 3.8], [1.1, 3.48], into('n3', 1)]],
  n1: [[from('n1'), [3.4, 4.6], [3.4, 5.28], into('n2', 1)], [[3.4, 4.6], [3.4, 3.92], into('n3', 0)], [[3.4, 3.92], [3.4, 2.52], into('next', 0)]],
  n2: [[from('n2'), [5.95, 5.5], [5.95, 4.82], into('half', 0)]],
  n3: [[from('n3'), [5.95, 3.7], [5.95, 4.38], into('half', 1)]],
  half: [[from('half'), [8.35, 4.6], [8.35, 2.9], [1.1, 2.9], [1.1, 0.22], into('n5', 0)], [[1.1, 1.12], into('n6', 0)]],
  carry: [[[0.4, -0.9], [1.1, -0.9], [1.1, -0.22], into('n5', 1)], [[1.1, -0.9], [1.1, -1.12], into('n7', 1)]],
  n5: [[from('n5'), [3.4, 0], [3.4, 0.68], into('n6', 1)], [[3.4, 0], [3.4, -0.68], into('n7', 0)], [[3.4, 0.68], [3.4, 2.08], into('next', 1)]],
  n6: [[from('n6'), [5.95, 0.9], [5.95, 0.22], into('sum', 0)]],
  n7: [[from('n7'), [5.95, -0.9], [5.95, -0.22], into('sum', 1)]],
  sum: [[from('sum'), [10.2, 0]], [[8.35, 0], [8.35, -2.2], [1.1, -2.2], [1.1, -3.28], into('set', 0)]],
  next: [[from('next'), [10.2, 2.3]]],
  store: [[[0.4, -4.4], [1.5, -4.4], [1.5, -3.72], into('set', 1)], [[1.5, -4.4], [1.5, -5.52], into('reset', 1)]],
  set: [[from('set'), [4.6, -3.5], [4.6, -3.28], into('bit', 0)], [[4.6, -3.5], [4.6, -4.4], [2.2, -4.4], [2.2, -5.08], into('reset', 0)]],
  reset: [[from('reset'), [4.6, -5.3], [4.6, -5.52], into('back', 1)]],
  bit: [[from('bit'), [10.2, -3.5]], [[7.6, -3.5], [7.6, -4.2], [5.4, -4.2], [5.4, -5.08], into('back', 0)]],
  back: [[from('back'), [7.6, -5.3], [7.6, -4.6], [5.1, -4.6], [5.1, -3.72], into('bit', 1)]],
};
const WIRES = Object.keys(ROUTES) as Wire[];
/** The wires that carry the visitor's own bit. */
const OWN: Wire[] = ['a', 'sum', 'bit'];
/** Seconds that one gate takes to answer. */
const DELAY = 0.34;
/** The switch that the camera falls into: the lower left one of the first gate. */
const TARGET: P = [AT.n1[0] - 0.27, AT.n1[1] - 0.2];

/** `set` is the visitor changing a bit. From then on the scene no longer plays by itself. */
export type Gates = Exhibit & { set(c: Partial<Wires>): void; readonly wires: Wires; /** Whether every gate has answered. */ readonly settled: boolean };

export function buildGates({ anchor }: Site): Gates {
  const scene = smallWorld({
    low: ['#1a3050', '#edcf9c'], high: ['#070d18', '#c99d63'], fog: [500, 2600], reach: 170,
    night: { at: [130, 260, 50], color: '#9cbcff', power: 1.7 }, day: { at: [-230, 190, 170], color: '#ffd7a0', power: 4.4 },
  });
  const root = put(scene, new THREE.Group()), g = put(root, new THREE.Group(), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  g.scale.setScalar(U);
  g.position.set(-TARGET[0] * U, 0, TARGET[1] * U);

  // The chip's surface goes on to the horizon: row after row of the same thing.
  const ground = paint('#1c2a3f', '#c4a677', 0.5, 0.15), ridge = paint('#2b405f', '#d8bd8c', 0.4, 0.2);
  box(g, ground, [5, 0, -0.42], [220, 220, 0.4]).castShadow = false;
  copies(g, unitBox, ridge, Array.from({ length: 150 }, (_, i): Spot => ({ at: [5, (i - 75) * 0.72, -0.2], size: [160, 0.28, 0.06] }))).castShadow = false;
  box(g, mats.tile, [5.3, 0.1, -0.1], [13.1, 13.6, 0.12], 0.05);

  // --- The gates: the usual sign for one, a D with a small ball where the answer is turned round, and its four switches on top of it
  const statics = put(g, new THREE.Group());
  const body = paint('#33475f', '#fbeccb', 0.5, 0.1), rail = paint('#c8713d', '#c4703c', 0.35, 0.9), bar = paint('#7f95b0', '#9c8f78', 0.4, 0.3);
  const sign = new THREE.Shape();
  sign.moveTo(-IN, -H / 2);
  sign.lineTo(IN - H / 2, -H / 2);
  sign.absarc(IN - H / 2, 0, H / 2, -Math.PI / 2, Math.PI / 2, false);
  sign.lineTo(-IN, H / 2);
  const slab = new THREE.ExtrudeGeometry(sign, { depth: 0.1, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 20 });
  const lights: { wire: Wire; when: number }[] = [], spots: Spot[] = [], balls: Spot[] = [];
  for (const gate of GATES) {
    const [x, y] = AT[gate], [a, b] = CIRCUIT[gate];
    mesh(statics, slab, body, [x, y, 0]);
    // Power along the top and ground along the bottom, then the strips of silicon: p-type above, n-type below.
    for (const s of [1, -1]) box(statics, rail, [x - 0.12, y + s * 0.42, 0.15], [0.86, 0.06, 0.03]);
    for (const s of [1, -1]) box(statics, bar, [x - 0.12, y + s * 0.2, 0.15], [0.8, 0.17, 0.05]);
    ([a, b] as Wire[]).forEach((wire, i) => {
      const at = x - 0.27 + i * 0.3;
      spots.push({ at: [at, y, 0.2], size: [0.07, 0.62, 0.06] });
      lights.push({ wire, when: 1 });
      // Each strip of silicon conducts under the gate that suits it: p-type when the wire is off, n-type when it is on.
      for (const [s, when] of [[1, 0], [-1, 1]]) {
        spots.push({ at: [at, y + s * 0.2, 0.17], size: [0.2, 0.19, 0.05] });
        lights.push({ wire, when });
      }
    });
    balls.push({ at: [x + IN + 0.09, y, 0.08], size: [0.085, 0.085, 0.085] });
  }
  bake(statics);
  const lamp = new THREE.MeshBasicMaterial(), cells = copies(g, unitBox, lamp, spots), knobs = copies(g, new THREE.SphereGeometry(1, 20, 14), lamp, balls);
  cells.castShadow = knobs.castShadow = false;

  // --- The wires
  const runs = WIRES.map((wire) => {
    const m = new THREE.MeshBasicMaterial(), o = put(g, new THREE.Group());
    for (const route of ROUTES[wire]) route.slice(1).forEach(([x, y], i) => {
      const p = route[i], across = Math.abs(x - p[0]) > Math.abs(y - p[1]), z = across ? 0.02 : 0.1;
      box(o, m, [(p[0] + x) / 2, (p[1] + y) / 2, z], across ? [Math.abs(x - p[0]) + 0.08, 0.08, 0.05] : [0.08, Math.abs(y - p[1]) + 0.08, 0.05]);
      if (i) rod(o, m, [p[0], p[1], 0.06], 0.075, 0.14, [Math.PI / 2, 0, 0], 14);
    });
    bake(o).children.forEach((c) => (c.castShadow = false));
    return { wire, m, on: 0 };
  });

  // --- The bits that go in and come out
  const tiles = new Tiles(g, TILES.length, 0.86, 1);
  const words = printed(canvas(1408, 1408, (c) => {
    c.setTransform(100, 0, 0, 100, 0, 0);
    c.textAlign = 'center';
    c.fillStyle = '#0f0';
    for (const k of TILES) {
      const [x, y] = ENDS[k];
      c.font = `700 0.5px ${SANS}`;
      c.fillText(NAMES[k], x + 1.74, 7.04 - y - 0.72);
    }
  }), { base: ['#18212d', '#ecd9b2'], r: ['#fff', '#fff'], g: ['#dfeaf6', '#2a1809'], b: ['#fff', '#fff'] }, { rough: 0.8, lit: [0.5, 0], transparent: true, blending: THREE.NormalBlending });
  // Only the letters are wanted, and the plate shows between them.
  words.alphaMap = words.map;
  sheet(g, words, [5.3, 0, -0.035], 14.08, 14.08).castShadow = false;

  // --- What happens, and when: the bits arrive, the answer runs through, and the loop is told to keep it
  let story: { at: number; wires: Wires }[] = [], own: Wires | undefined, since = 0, was = 0, wires = still(1);
  const at = (t: number) => (story.findLast((s) => s.at <= t) ?? story[0]).wires;
  const off = uniformPair('#5a4a44', '#a98a62'), colour = new THREE.Color(), dark = new THREE.Color();
  const shade = (on: number, mine: boolean) => colour.copy(off.value).lerp(dark.copy((mine ? letterColor : dataColor).value).multiplyScalar(mix(1.5, 0.95, daylight)), on);
  let daylight = 0;
  onTheme((t) => (daylight = t));
  const lit = lights.map(() => 0), round = GATES.map(() => 0);

  return {
    id: 'gates', root, moves: { door: 1, cooler: 1, lid: 1, turn: 1, rise: 1 }, span: 7.4,
    world: { scene, anchor: { ...anchor, scale: 1e-7 }, near: [4200, 1500], aside: true },
    shot: (wide) => ({ world: 'gates', at: new THREE.Vector3((5.3 - TARGET[0]) * U, 0, (TARGET[1] - 0.1) * U), yaw: 0.1, pitch: 1.05, w: 12.4 * U, h: (wide ? 12.6 : 12.2) * U, aperture: 0.4 }),
    prepare(j) {
      // The sum that turns the letter into a capital, at the bit that changes.
      const { a, b, carryIn } = addBits(j.before, 256 + j.plus).columns[j.column];
      let now = still(a);
      story = [{ at: 0, wires: now }];
      own = undefined;
      for (const [t, change] of [[0.8, { a }], [2.6, { b, carry: carryIn }], [5, { store: 1 }], [6.6, { store: 0 }]] as [number, Partial<Wires>][]) {
        now = { ...now, ...change };
        story.push({ at: t, wires: now });
        const end = settle(now);
        for (let k = 1; JSON.stringify(now) !== JSON.stringify(end); k++) story.push({ at: t + k * DELAY, wires: (now = tick(now)) });
      }
    },
    get wires() {
      return own ?? wires;
    },
    get settled() {
      const now = own ?? wires;
      return JSON.stringify(tick(now)) === JSON.stringify(now);
    },
    set(c) {
      own = { ...(own ?? wires), ...c };
      since = 0;
    },
    busy: () => runs.some((r) => r.on !== wires[r.wire]),
    pose(show, t, _wide, dt) {
      root.visible = true;
      if (!show) return;
      // Wound back or arrived at again, it plays from the start.
      if (t < was) own = undefined;
      was = t;
      since += Math.abs(dt);
      if (own && since > DELAY) {
        own = tick(own);
        since = 0;
      }
      wires = own ?? at(t);
      const slide = dt ? 1 - Math.exp(-Math.abs(dt) * 14) : 1, ease = (from: number, to: number) => (Math.abs(to - from) < 0.004 ? to : from + (to - from) * slide);
      for (const r of runs) {
        r.on = ease(r.on, wires[r.wire]);
        r.m.color.copy(shade(r.on, OWN.includes(r.wire)));
      }
      lights.forEach((l, i) => {
        lit[i] = ease(lit[i], wires[l.wire] === l.when ? 1 : 0);
        cells.setColorAt(i, shade(lit[i], false));
      });
      GATES.forEach((gate, i) => {
        round[i] = ease(round[i], wires[gate]);
        knobs.setColorAt(i, shade(round[i], OWN.includes(gate)));
      });
      cells.instanceColor!.needsUpdate = knobs.instanceColor!.needsUpdate = true;
      TILES.forEach((k, i) => tiles.set(i, { at: [ENDS[k][0], ENDS[k][1], 0.12], glyph: 48 + wires[k], lit: wires[k], letter: OWN.includes(k) ? 1 : 0 }));
      tiles.done();
    },
    labels(t) {
      const spot = (x: number, y: number, z = 0.15) => g.localToWorld(new THREE.Vector3(x, y, z)), round = (x0: number, y0: number, x1: number, y1: number) => [corners(new THREE.Box3(new THREE.Vector3(x0, y0, 0), new THREE.Vector3(x1, y1, 0.2)), g)];
      return t < 0.4 ? [] : [
        { id: 'logic-gate', text: 'One gate', at: spot(AT.n2[0], AT.n2[1] + H / 2), part: round(AT.n2[0] - IN, AT.n2[1] - H / 2, AT.n2[0] + OUT, AT.n2[1] + H / 2) },
        { id: 'adder', text: 'Nine gates that add', at: spot(8.35, 3.7), part: round(1.5, -1.5, 9.7, 6.1) },
        { id: 'bit-loop', text: 'Four gates that remember', at: spot(7.6, -4.9), part: round(2.7, -5.9, 7.7, -2.9) },
      ];
    },
    uncovered: () => [
      ...TILES.map((k) => [ENDS[k][0] - 0.9, ENDS[k][1] - 1, ENDS[k][0] + 0.9, ENDS[k][1] + 0.6]),
      ...GATES.map((k) => [AT[k][0] - IN, AT[k][1] - H / 2, AT[k][0] + OUT, AT[k][1] + H / 2 - 0.05]),
      // Where the wires of the loop cross.
      [3.5, -5.6, 7.6, -3],
    ].map(([x0, y0, x1, y1]) => corners(new THREE.Box3(new THREE.Vector3(x0, y0, 0), new THREE.Vector3(x1, y1, 0.2)), g)),
  };
}
