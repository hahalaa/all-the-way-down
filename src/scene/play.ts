/** The playground's picture: the stack as a column of cards, the heap as a tray of byte tiles, and threads of light for the pointers between them. */
import * as THREE from 'three';
import { mats } from './look';
import { box, clamp, MONO, put, SANS, type V3 } from './kit';
import { Card, Thread, Tiles } from './paper';
import { ACCENT, QUIET, T, TEXT, write } from './software';
import type { Exhibit } from './exhibit';
import type { Site } from './more';
import { HEAP_SIZE, Playground, SLOTS, type State } from '../model/playground';

const ROWS = HEAP_SIZE / 16, HEADER = 16, ROW = T * 1.24, HIGH = ROWS * ROW;
const FRAME = { h: 0.236, gap: 0.016, line: 0.054 };
/** Frames on show at once. With more, the ones between main and the newest are counted on one card. */
const MOST = 5;

type Placed = { card: Card; at: THREE.Vector3; size: number; goal: number };
export type Play = Exhibit & { show(s: State): void };

export function buildPlay({ inside, clock }: Site): Play {
  const g = put(inside, new THREE.Group(), [1.2, 1.95, 1.35]);
  const heap = put(g, new THREE.Group()), stack = put(g, new THREE.Group());
  const tray = box(heap, mats.shellDark, [0, 0, -0.035], [16 * T + 0.06, HIGH + 0.05, 0.02]);
  const tiles = new Tiles(heap, HEAP_SIZE, T * 0.93, T * 1.05);
  const wires = put(g, new THREE.Group());
  const threads = Array.from({ length: MOST * SLOTS }, () => ({ live: new Thread(wires, clock, 0.0042, 'data'), stale: new Thread(wires, clock, 0.0042, 'letter'), key: '' }));
  const placed = new Map<string, Placed>();
  let state = new Playground().state, wide = true, dirty = true, shown = 0, moving = false;
  /** What every tile is heading for, and where it is now: size, how lit, how faded. */
  const goal = new Float32Array(HEAP_SIZE * 3), now = new Float32Array(HEAP_SIZE * 3), glyph = new Uint8Array(HEAP_SIZE), touched = new Uint8Array(HEAP_SIZE);

  const width = () => (wide ? 0.72 : 0.47);
  const spot = (offset: number): V3 => [((offset % 16) - 7.5) * T, ((ROWS - 1) / 2 - Math.floor(offset / 16)) * ROW, 0];
  const place = (parent: THREE.Object3D, key: string, at: V3, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    let p = placed.get(key);
    if (!p) placed.set(key, (p = { card: new Card(parent, w, h, 1100, draw), at: new THREE.Vector3(...at), size: 0, goal: 1 }));
    p.at.set(...at);
    p.goal = 1;
    // A new card grows where it belongs; one that is already there slides.
    if (!p.size) p.card.group.position.set(...at);
  };

  const arrange = () => {
    dirty = false;
    // Where the picture is small, the words on the cards are larger.
    const small = wide ? 1 : 1.25, w = width(), { frames, blocks, bytes, event } = state, base = blocks[0].at - HEADER;
    const span = w + (wide ? 0.16 : 0.09) + 16 * T + 0.06;
    stack.position.x = -span / 2 + w / 2;
    heap.position.x = span / 2 - (16 * T + 0.06) / 2;
    for (const p of placed.values()) p.goal = 0;

    // --- The heap
    goal.fill(0);
    touched.fill(0);
    blocks.forEach((b) => {
      const at = b.at - base, last = b.used && b.name === event.name && !['free', 'lose'].includes(event.kind);
      const y = spot(at - HEADER)[1], name = b.used ? (b.lost ? `${b.name}, lost` : b.name) : 'free', big = wide ? 1 : 1.18;
      place(heap, `${name}/${b.size}/${at}/${wide}`, [0, y, 0.004], T * 15.9, T * 1.1, (c) => {
        write(c, name, 0.014, T * 0.82, T * 0.86 * big, b.used && !b.lost ? TEXT : QUIET);
        write(c, `${b.size} bytes`, T * 15.6, T * 0.82, T * 0.82 * big, QUIET, SANS, 'right');
      });
      for (let n = 0; n < b.size; n++) {
        const o = at + n, byte = bytes[o];
        glyph[o] = byte > 31 && byte < 127 ? byte : 0;
        goal.set([1, last ? 0.85 : b.used && !b.lost ? 0.34 : 0, b.used ? (b.lost ? 0.55 : 0) : 1], o * 3);
        touched[o] = last ? 1 : 0;
      }
    });

    // --- The stack, oldest at the top, because it grows towards lower addresses
    const top = HIGH / 2 + 0.025, hidden = Math.max(0, frames.length - MOST), list = frames.map((f, depth) => ({ f, depth })).filter(({ depth }) => !hidden || depth === 0 || depth > hidden + 1);
    const ends = new Map<number, V3>();
    list.forEach(({ f, depth }, i) => {
      const row = i + (hidden && depth ? 1 : 0), y = top - FRAME.h / 2 - row * (FRAME.h + FRAME.gap), current = depth === frames.length - 1 && !state.over;
      const words = f.slots.map((v) => v?.name ?? '');
      place(stack, `${depth}/${f.name}/${words}/${current}/${wide}`, [0, y, current ? 0.03 : 0], w, FRAME.h, (c) => {
        if (current) {
          c.fillStyle = 'rgba(255,0,0,.2)';
          c.fillRect(0, 0, w, 0.068);
        }
        write(c, `${f.name}()`, 0.022, 0.05, 0.047 * small, TEXT, MONO);
        if (wide && f.back) write(c, `back to ${f.back}`, w - 0.022, 0.05, 0.043, QUIET, SANS, 'right');
        words.forEach((name, k) => {
          const line = 0.112 + k * FRAME.line;
          write(c, name || 'empty', 0.05, line, 0.044 * small, name ? TEXT : QUIET);
          if (name && wide) write(c, `0x${f.slots[k]!.points.toString(16).toUpperCase()}`, w - 0.05, line, 0.038, f.slots[k]!.state === 'freed' ? ACCENT : QUIET, MONO, 'right');
        });
      });
      f.slots.forEach((v, k) => v && ends.set(depth * SLOTS + k, [w / 2 + 0.004, y + FRAME.h / 2 - 0.1 - k * FRAME.line, 0.02 + (current ? 0.03 : 0)]));
    });
    if (hidden) {
      const count = frames.length - list.length, text = `${count} more calls`;
      place(stack, `more/${text}/${wide}`, [0, top - FRAME.h * 1.5 - FRAME.gap, 0], w, FRAME.h, (c) => {
        write(c, text, 0.022, 0.1, wide ? 0.062 : 0.05);
        write(c, wide ? 'each with its own frame' : 'one frame each', 0.022, 0.165, wide ? 0.046 : 0.04, QUIET);
      });
    }

    // --- One thread for each pointer
    const wanted = frames.flatMap((f, depth) => f.slots.flatMap((v, k) => (v && ends.has(depth * SLOTS + k) ? [{ v, from: ends.get(depth * SLOTS + k)! }] : [])));
    threads.forEach((t, i) => {
      const want = wanted[i], key = want ? `${want.from}/${want.v.points}/${want.v.state}/${wide}` : '';
      if (key === t.key) return;
      t.key = key;
      t.live.reach(0);
      t.stale.reach(0);
      if (!want) return;
      const a = new THREE.Vector3(...want.from).add(stack.position), to = spot(Math.max(0, want.v.points - base - HEADER));
      const b = new THREE.Vector3(heap.position.x + to[0] - T * 0.5, to[1], 0.012);
      const line = want.v.state === 'live' ? t.live : t.stale;
      line.route([a, a.clone().setX(a.x + 0.03), b.clone().setX(b.x - 0.035), b], 5);
      line.reach(1);
    });
  };

  return {
    id: 'playground', root: g, moves: { door: 1, cooler: 1 },
    shot(landscape) {
      wide = landscape;
      return { world: 'desk', at: new THREE.Vector3(1.2, 1.95, 1.37), yaw: 0.1, pitch: 0.09, w: width() + (landscape ? 0.16 : 0.09) + 16 * T + 0.16, h: HIGH + (landscape ? 0.16 : 0.1), aperture: 1.2 };
    },
    busy: () => moving,
    show(s) {
      state = s;
      dirty = true;
    },
    pose(show, _t, landscape, dt) {
      g.visible = show > 0.001;
      if (!g.visible) {
        shown = 0;
        return;
      }
      if (landscape !== wide || !placed.size) dirty = true;
      wide = landscape;
      if (dirty) arrange();
      const ease = dt ? 1 - Math.exp(-dt * 9) : 1, change = show !== shown;
      shown = show;
      let sliding = false;
      for (const [key, p] of placed) {
        sliding ||= Math.abs(p.goal - p.size) > 0.002 || p.card.group.position.distanceTo(p.at) > 1e-4;
        p.size += (p.goal - p.size) * ease;
        if (!p.goal && p.size < 0.02) {
          p.card.remove();
          placed.delete(key);
          continue;
        }
        p.card.group.position.lerp(p.at, ease);
        p.card.group.scale.setScalar(Math.max(0.001, p.size * show));
      }
      tray.scale.setScalar(Math.max(0.001, clamp(show * 1.4)));
      wires.visible = show > 0.98;
      moving = change;
      for (let i = 0; i < now.length; i++) {
        const d = goal[i] - now[i];
        if (Math.abs(d) < 0.002) continue;
        now[i] += d * ease;
        moving = true;
      }
      const still = !moving;
      moving ||= sliding;
      if (still) return;
      for (let o = 0; o < HEAP_SIZE; o++) {
        const at = spot(o), lit = now[o * 3 + 1];
        tiles.set(o, { at: [at[0], at[1], lit * 0.012], glyph: glyph[o], lit, letter: touched[o], fade: now[o * 3 + 2], size: now[o * 3] * show });
      }
      tiles.done();
    },
  };
}
