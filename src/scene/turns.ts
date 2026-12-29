/** Who runs on which core, one slice of time after another. The order comes from the working model of the operating system. */
import { diagram, type Diagram } from './diagram';
import { QUIET, T, write } from './software';
import type { Site } from './more';
import { NOTES, PROGRAMS, SLICES, turns, type Turns } from '../model/turns';

const SIDE = 0.24, W = SIDE + SLICES * T, LEFT = -W / 2, ROW = 0.078, MOST = 8, TOP = 0.42, FIRST = TOP - 0.3;
/** Seconds of the scene for one slice. */
const SLICE = 0.42;

type Setting = { busy: number; cores: number; keys: number[] };
export type Lanes = Diagram & { set(s: Setting): void };

export function buildTurns(site: Site): Lanes {
  let set: Setting = { busy: 12, cores: 4, keys: [] }, run: Turns = turns(set.busy, set.cores);
  const self = diagram(site, {
    id: 'turns', w: W + 0.14, h: 0.94, tiles: PROGRAMS.length + MOST * SLICES,
    span: () => SLICES * SLICE,
    cards(card) {
      card(0, TOP - 0.04, W, 0.08, (c) => {
        write(c, 'Programs', 0.025, 0.056, 0.054);
        write(c, 'lit: running now. faded: asleep', W - 0.025, 0.055, 0.043, QUIET, undefined, 'right');
      });
      card(0, TOP - 0.215, W, 0.066, (c) => write(c, 'Each square is one turn on a core', 0.025, 0.047, 0.046));
      for (let i = 0; i < set.cores; i++) card(LEFT + SIDE / 2 - 0.01, FIRST - i * ROW, SIDE - 0.04, 0.062, (c) => write(c, `Core ${i + 1}`, 0.02, 0.045, 0.046));
    },
    tell(tiles, t) {
      const at = Math.min(SLICES - 1, Math.floor(t / SLICE)), into = Math.min(1, (t / SLICE - at) * 3);
      const now = new Set(run.cores.map((c) => c[at]));
      PROGRAMS.forEach((p, i) => {
        const own = p === NOTES, on = now.has(p), awake = i < set.busy || on;
        tiles.set(i, { at: [(i - (PROGRAMS.length - 1) / 2) * (W / PROGRAMS.length), TOP - 0.13, on ? 0.015 : 0], glyph: p.charCodeAt(0), lit: on ? (own ? 1 : 0.6) : 0, letter: own ? 1 : 0, fade: awake ? 0 : 0.85 });
      });
      for (let c = 0; c < MOST; c++) for (let s = 0; s < SLICES; s++) {
        const p = run.cores[c]?.[s], own = p === NOTES;
        tiles.set(PROGRAMS.length + c * SLICES + s, {
          at: [LEFT + SIDE + (s + 0.5) * T, FIRST - c * ROW, 0], glyph: p ? p.charCodeAt(0) : 0, letter: own ? 1 : 0,
          lit: p ? (own ? 1 : s === at ? 0.6 : 0.2) : 0, fade: p ? 0 : 0.7, size: c < set.cores && s <= at ? (s === at ? into : 1) : 0,
        });
      }
    },
  });
  return Object.assign(self, {
    set(v: Setting) {
      set = v;
      run = turns(v.busy, v.cores, v.keys);
      self.changed();
    },
  });
}
