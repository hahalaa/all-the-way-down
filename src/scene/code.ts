/** One line of the app's code, the instruction it became, and the 32 bits that instruction is. All read from the assembled program. */
import * as THREE from 'three';
import { mix } from './look';
import { MONO, put, ramp, SANS, type V3 } from './kit';
import { Card, Thread, Tiles } from './paper';
import { ACCENT, QUIET, T, TEXT, write } from './software';
import type { Exhibit } from './exhibit';
import type { Site } from './more';
import { CODE, type Journey } from '../model/app';

/** The parts of an instruction, from its first bit: how many bits each takes, and what they say. */
type Field = [bits: number, says: string];
const ADD: Field[] = [[12, 'the number −32'], [5, 'from a0'], [3, 'add'], [5, 'into a0'], [7, 'uses a number']];
const COMPARE: Field[] = [[7, 'how far'], [5, 'with t0'], [3 + 2, 'compare a0'], [3, 'less?'], [5, 'how far'], [7, 'a jump']];

export function buildCode({ inside, clock }: Site): Exhibit {
  const g = put(inside, new THREE.Group(), [1.2, 1.95, 1.35]), tiles = new Tiles(g, 32, T * 0.93, T * 1.12);
  const down = new Thread(g, clock, 0.0045, 'data'), over = new Thread(g, clock, 0.0045, 'data');
  let j: Journey | undefined, wide: boolean | undefined, code: Card | undefined, step: Card | undefined, says: Card[] = [], spots: { at: V3; field: number }[] = [];

  const layout = (landscape: boolean) => {
    wide = landscape;
    for (const c of [code, step, ...says]) c?.remove();
    if (!j) return;
    const { changes, instruction } = j, chosen = changes ? 2 : 1, D = 1200;
    const lines = landscape ? CODE : CODE.slice(0, 4), size = landscape ? 0.0405 : 0.05, gap = landscape ? 0.0575 : 0.07;
    const w = landscape ? 0.98 : 1.04, h = 0.1 + lines.length * gap + 0.02;
    code = new Card(g, w, h, D, (c) => {
      write(c, 'The code', 0.04, 0.068, 0.056, QUIET);
      c.fillStyle = 'rgba(255,0,0,.34)';
      c.fillRect(0, 0.138 + chosen * gap - gap * 0.72, w, gap);
      lines.forEach((l, i) => write(c, l, 0.04, 0.138 + i * gap, size, TEXT, MONO));
    });
    const sw = landscape ? 0.92 : 1.04, sh = landscape ? 0.4 : 0.25, big = landscape ? 0.075 : 0.068;
    step = new Card(g, sw, sh, D, (c) => {
      const y = landscape ? 0.02 : 0;
      write(c, 'One instruction', 0.04, y + 0.066, 0.056, QUIET);
      write(c, instruction.text, 0.04, y + (landscape ? 0.175 : 0.15), big, ACCENT, MONO);
      write(c, changes ? 'Put a0 plus −32 into a0.' : 'If a0 is less than t0, jump to “ready”.', 0.04, y + (landscape ? 0.27 : 0.215), landscape ? 0.052 : 0.05);
      if (landscape) write(c, changes ? 'a0 holds your letter.' : 'a0 holds your key, and t0 holds 97.', 0.04, 0.35, 0.052);
    });
    const top = landscape ? 0.62 : 0.56;
    code.group.position.set(landscape ? -0.5 : 0, top - h / 2, 0);
    step.group.position.set(landscape ? 0.52 : 0, landscape ? top - 0.02 - chosen * 0.05 - sh / 2 : top - h - 0.05 - sh / 2, 0.02);

    // The bits, in groups. A phone breaks them over three rows.
    const fields = changes ? ADD : COMPARE, rows = landscape ? [fields.length] : changes ? [1, 3, 1] : [2, 2, 2], GAP = 0.045, ROW = 0.175;
    spots = [];
    says = [];
    let field = 0, y = landscape ? -0.36 : (step.group.position.y - sh / 2 - 0.085);
    for (const count of rows) {
      const list = fields.slice(field, field + count), width = list.reduce((sum, [n]) => sum + n * T + GAP, -GAP);
      let x = -width / 2;
      for (const [n, text] of list) {
        for (let i = 0; i < n; i++) spots.push({ at: [x + (i + 0.5) * T, y, 0.01], field });
        const card = new Card(g, n * T, 0.062, D, (c) => write(c, text, (n * T) / 2, 0.045, landscape ? 0.043 : 0.047, TEXT, SANS, 'center'));
        card.group.position.set(x + (n * T) / 2, y - 0.073, 0);
        says.push(card);
        x += n * T + GAP;
        field++;
      }
      y -= ROW;
    }
    const v = (x: number, y: number, z = 0.02) => new THREE.Vector3(x, y, z), line = top - 0.138 - chosen * gap + 0.014, s = step.group.position;
    if (landscape) over.route([v(-0.5 + w / 2 - 0.06, line), v(-0.5 + w / 2, line, 0.04), v(s.x - sw / 2, line, 0.05), v(s.x - sw / 2 + 0.03, line, 0.03)], 5);
    else over.route([v(w / 2 - 0.16, line), v(w / 2 - 0.05, line, 0.05), v(w / 2 - 0.05, s.y + sh / 2 - 0.02, 0.06), v(w / 2 - 0.12, s.y + sh / 2 - 0.05, 0.04)], 5);
    down.route([v(s.x, s.y - sh / 2 + 0.01), v(s.x, s.y - sh / 2 - 0.02, 0.05), v(spots[0].at[0], spots[0].at[1] + 0.08, 0.05), v(spots[0].at[0], spots[0].at[1] + 0.04)], 5);
  };

  return {
    id: 'code', root: g, moves: { door: 1, cooler: 1 }, span: 7,
    shot: (landscape) => ({ world: 'desk', at: new THREE.Vector3(1.2, landscape ? 2.04 : 1.88, 1.37), yaw: 0.09, pitch: 0.07, w: landscape ? 2.14 : 1.12, h: landscape ? 1.36 : 1.34, aperture: 1.2 }),
    prepare(journey) {
      j = journey;
      wide = undefined;
    },
    pose(show, t, landscape) {
      g.visible = show > 0.001;
      if (!g.visible || !j) return;
      if (wide !== landscape) layout(landscape);
      const grow = (o: Card | undefined, k: number) => o?.group.scale.setScalar(Math.max(0.001, k));
      grow(code, ramp(show, 0.1, 0.9));
      grow(step, ramp(t, 1.7, 2.6) * show);
      over.reach(show > 0.98 ? ramp(t, 0.9, 1.9) : 0);
      down.reach(show > 0.98 ? ramp(t, 3, 3.7) : 0);
      says.forEach((c, i) => grow(c, ramp(t, 3.9 + i * 0.45, 4.5 + i * 0.45) * show));
      spots.forEach(({ at, field }, i) => {
        const k = ramp(t, 3.6 + field * 0.45 + (i % 12) * 0.03, 4.3 + field * 0.45 + (i % 12) * 0.03), bit = (j!.instruction.word >>> (31 - i)) & 1;
        tiles.set(i, { at: [at[0], at[1], at[2] + Math.sin(k * Math.PI) * 0.06], glyph: 48 + bit, lit: bit * 0.75, size: mix(0.4, 1, k) * (k > 0 ? 1 : 0) * show });
      });
      tiles.done();
    },
  };
}
