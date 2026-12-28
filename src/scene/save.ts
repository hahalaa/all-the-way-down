/** Where a saved file is, moment by moment: in the app's memory, in the operating system's copy, and in the pages of the drive. */
import { diagram, type Diagram } from './diagram';
import { QUIET, T, write } from './software';
import { clamp } from './kit';
import type { Site } from './more';
import { NOTE } from '../model/app';
import { length, saving, type Save } from '../model/save';

const LONG = 17, SIDE = 0.4, W = SIDE + LONG * T, LEFT = -W / 2, TOP = 0.45;
const ROWS = ['Notes app', 'System’s copy', 'Page 1', 'Page 2', 'Page 3', 'Page 4'], Y = [-0.145, -0.23, -0.445, -0.53, -0.615, -0.7].map((y) => TOP + y);
const OLD = 3, NEW = 4, OTHER: Record<number, string> = { 2: 'BUY MILK AND TEA', 5: 'SONG ONE, SIDE B' };

export type Saving = Diagram & { set(save: Save): void };

export function buildSave(site: Site): Saving {
  let save: Save = { wait: false }, letter = 'A', file = '';
  const self = diagram(site, {
    id: 'save', w: W + 0.14, h: 0.98, tiles: ROWS.length * LONG,
    span: () => length(save),
    prepare: (j) => void (letter = j.capital),
    cards(card) {
      const head = (y: number, title: string, more: string) => card(0, TOP + y, W, 0.082, (c) => {
        write(c, title, 0.025, 0.058, 0.056);
        write(c, more, W - 0.025, 0.057, 0.045, QUIET, undefined, 'right');
      });
      head(-0.05, 'Memory', 'forgets everything without power');
      head(-0.35, 'The drive', `the note is in page ${file === 'new' ? NEW - 1 : OLD - 1}`);
      ROWS.forEach((name, i) => card(LEFT + SIDE / 2 - 0.01, Y[i], SIDE - 0.04, 0.068, (c) => write(c, name, 0.02, 0.048, 0.048)));
    },
    tell(tiles, t) {
      const m = saving(save, t), whole = `${NOTE}${letter}`;
      if (m.file !== file) {
        file = m.file;
        self.changed();
      }
      // What is in memory fades within a second of the power going.
      const lost = save.pulled === undefined ? 0 : clamp((t - save.pulled) * 1.3), back = m.file === 'new' ? whole : NOTE;
      ROWS.forEach((_, row) => {
        const text = row === OLD ? NOTE : row === NEW || row < 2 ? whole : OTHER[row];
        for (let i = 0; i < LONG; i++) {
          const n = i / LONG, memory = row < 2;
          let has = row === 0 ? 1 : row === 1 ? Number(saving({ wait: save.wait }, Math.min(t, save.pulled ?? t)).system > n) : row === NEW ? Number(m.page > n) : 1;
          if (memory) has *= clamp(1.6 - lost * 1.6 - ((i * 7) % 10) / 16);
          let shown = text;
          if (row === 0 && m.read > n) [has, shown] = [1, back];
          const code = has > 0.02 ? (shown.charCodeAt(i) || 0) : 0, blank = !code || code === 32, own = !blank && (row < 2 || row === NEW) && i === LONG - 1;
          tiles.set(row * LONG + i, {
            at: [LEFT + SIDE + (i + 0.5) * T, Y[row], 0], glyph: blank ? 0 : code, letter: own ? 1 : 0,
            // The page that the map leads to is the note. The others are only bytes on the drive.
            lit: own ? 0.95 * has : blank && !has ? 0 : (memory ? 0.42 : row === (m.file === 'new' ? NEW : OLD) ? 0.42 : 0.1) * has, fade: 1 - Math.min(1, has),
          });
        }
      });
    },
    power: (t) => saving(save, t).power,
  });
  return Object.assign(self, { set: (v: Save) => void (save = v) });
}
