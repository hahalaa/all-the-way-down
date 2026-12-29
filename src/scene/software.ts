/**
 * Software made visible, floating in front of the motherboard: the operating system's list of programs,
 * the heap as a tray of byte tiles, and the Software Lens. Everything shown is read from the working models.
 */
import * as THREE from 'three';
import { mats, printed, signal, letterColor, dataColor, mix } from './look';
import { box, canvas, clamp, MONO, put, ramp, SANS, type V3 } from './kit';
import { Card, chime, Thread, Tiles } from './paper';
import { memoryStick, STICK, STICK_TURN, STICKS } from './computer';
import { dieMaterial, ringPlane } from './processor';
import { System, type Program } from '../model/system';
import { kindOf } from '../content/stops';
import { CODE, REGIONS, type Journey } from '../model/app';
import { hex } from '../model/memory';

type Pen = CanvasRenderingContext2D;
export const TEXT = '#0f0', ACCENT = '#f00', QUIET = '#00f';
export const write = (c: Pen, t: string, x: number, y: number, size: number, ink = TEXT, font = SANS, align: CanvasTextAlign = 'left') => {
  c.fillStyle = ink;
  c.textAlign = align;
  const own = c.font = `${font === MONO ? 700 : 500} ${size}px ${font}`;
  // The zero of the words' own font looks like an o, so registers and addresses are set in the font of the code.
  const parts = font === SANS && align === 'left' ? t.split(/\b([at]\d|0x\w+)\b/) : [t];
  parts.forEach((part, i) => {
    if (i % 2) c.font = `700 ${size * 0.86}px ${MONO}`;
    c.fillText(part, x, y);
    x += c.measureText(part).width;
    c.font = own;
  });
};

// ---------------------------------------------------------------- The operating system

const SLIP = { w: 0.33, h: 0.078 };

export function buildSystem(parent: THREE.Object3D) {
  const g = put(parent, new THREE.Group());
  const first = new System();
  const names = [...first.programs.map((p) => p.name), 'operating system'];
  const N = names.length, S = 1400;
  const atlas = canvas(SLIP.w * 2 * S, SLIP.h * 13 * S, (c) => {
    c.setTransform(S, 0, 0, S, 0, 0);
    names.forEach((n, i) => write(c, n, (i % 2) * SLIP.w + 0.022, Math.floor(i / 2) * SLIP.h + 0.053, 0.044));
  });
  const slip = (ink: [string, string], base: [string, string], lit: [number, number]) =>
    printed(atlas, { base, r: ink, g: ink, b: ink }, { rough: 0.8, lit });
  const plain = slip(['#a9b9cc', '#1e1008'], ['#141e2c', '#ecd9b2'], [0.55, 0]);
  const chosen = slip(['#ffffff', '#fff8ea'], ['#7d0f2a', '#8f0d2e'], [0.55, 0.25]);
  const kernel = slip(['#000000', '#2e1a08'], ['#5f9ad8', '#eaa63e'], [0, 0]);
  const slips = names.map((_, i) => {
    const o = put(g, new THREE.Group());
    box(o, mats.tile, [0, 0, -0.008], [SLIP.w, SLIP.h, 0.014], 0.004);
    const q = new THREE.PlaneGeometry(SLIP.w * 0.985, SLIP.h * 0.96);
    const uv = q.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 2) + uv.getX(k)) / 2, 1 - (Math.floor(i / 2) + 1 - uv.getY(k)) / 13);
    const face = put(o, new THREE.Mesh(q, i === 0 ? chosen : i === N - 1 ? kernel : plain), [0, 0, 0.0002]);
    face.receiveShadow = true;
    return o;
  });
  const steps: { programs: Program[]; ready: string[] }[] = [];
  {
    // The same few moments every time: before the key, after the wake-up, and after the next turn on core 1.
    const os = new System();
    const snap = () => {
      const programs = os.programs.map((p) => ({ ...p }));
      steps.push({ programs, ready: programs.filter((p) => p.state === 'ready').map((p) => p.name) });
    };
    snap();
    os.wake('a key');
    snap();
    os.tick(0);
    snap();
  }
  const PITCH = SLIP.h + 0.013, COL = SLIP.w + 0.025;
  // A phone has no room for the whole crowd: two columns, the first few sleepers, and a count of the rest.
  const SEATS = 5, asleep = steps[0].programs.filter((x) => x.state === 'waiting').map((x) => x.name);
  const place = (step: number, name: string, wide: boolean): V3 => {
    const s = steps[step];
    const p = s.programs.find((x) => x.name === name)!;
    if (p.state === 'running') return wide ? [COL * 1.62, 0.32 - p.core * PITCH * 1.25, 0] : [COL * 0.52, 0.32 - p.core * PITCH, 0];
    if (p.state === 'ready') return [COL * 0.52, (wide ? 0.32 : -0.15) - s.ready.indexOf(name) * PITCH, 0];
    // Sleeping programs keep the seat they had at the start.
    const i = asleep.indexOf(name);
    return wide ? [-COL * 1.62 + (i % 2) * COL, 0.32 - Math.floor(i / 2) * PITCH, 0] : [-COL * 0.52, 0.32 - i * PITCH, 0];
  };

  const titles = ['Waiting', 'Ready', 'On a core', `and ${asleep.length - SEATS} more`].map((text) => {
    const k = new Card(g, SLIP.w, 0.07, 900, (c) => write(c, text, 0.022, 0.05, 0.05, QUIET));
    return k;
  });
  let note: Card | undefined;
  const sound = chime([2.4, 4], [3.6, 6], [5.4, 7], [8, 9]);
  return {
    group: g,
    prepare(j: Journey) {
      note?.remove();
      note = new Card(g, 0.62, 0.17, 900, (c) => {
        write(c, `key number ${j.key}`, 0.03, 0.066, 0.05, TEXT, MONO);
        write(c, `is the ${kindOf(j.letter)} ${j.letter}`, 0.03, 0.132, 0.05, ACCENT);
      });
    },
    /** What each moment looks like, in seconds since arriving. */
    pose(show: number, t: number, wide: boolean) {
      g.visible = show > 0.001;
      if (!g.visible) return;
      sound(t);
      titles[0].group.position.set(-COL * (wide ? 1.62 : 0.52), 0.42, 0);
      titles[1].group.position.set(COL * 0.52, wide ? 0.42 : -0.05, 0);
      titles[2].group.position.set(COL * (wide ? 1.62 : 0.52), 0.42, 0);
      titles[3].group.position.set(-COL * 0.52, 0.32 - SEATS * PITCH, 0);
      const irq = ramp(t, 2.4, 3.0), done = ramp(t, 7.6, 8.2);
      const woke = ramp(t, 5.4, 6.4), run = ramp(t, 8.0, 9.0);
      names.forEach((n, i) => {
        const o = slips[i];
        const enter = ramp(show, (i % 9) * 0.05, 0.5 + (i % 9) * 0.05);
        o.scale.setScalar(Math.max(0.001, enter));
        if (i === N - 1) {
          // The operating system borrows core 1 while it deals with the key.
          o.visible = irq > 0 && done < 1;
          const away = 1 - irq + done;
          o.scale.setScalar(Math.max(0.001, enter * (1 - away)));
          o.position.set(COL * (wide ? 1.62 : 0.52) + 0.2 * away, 0.32, 0.05 + 0.1 * away);
          return;
        }
        o.visible = wide || asleep.indexOf(n) < SEATS;
        const a = place(0, n, wide), b = place(1, n, wide), c = place(2, n, wide);
        o.position.set(mix(mix(a[0], b[0], woke), c[0], run), mix(mix(a[1], b[1], woke), c[1], run), 0);
        const moving = Math.sin(woke * Math.PI) + Math.sin(run * Math.PI);
        if (i === 0 || c[1] !== b[1] || c[0] !== b[0]) {
          // Two programs swap places, so they pass on either side of each other.
          const side = (i === 0 ? 1 : -1) * Math.sin(run * Math.PI);
          o.position.z = 0.09 * moving + 0.03 * side;
          o.position[wide ? 'y' : 'x'] += (wide ? 0.05 : -0.18) * side;
        }
        // Programs that are asleep sit further back.
        o.position.z -= asleep.includes(n) && !(i === 0 && t > 5.4) ? 0.035 : 0;
      });
      titles.forEach((k, i) => k.group.scale.setScalar(Math.max(0.001, i === 3 && wide ? 0 : ramp(show, 0.3, 0.9))));
      if (note) {
        const n = ramp(t, 3.6, 4.4) * ramp(show, 0.5, 1);
        note.group.scale.setScalar(Math.max(0.001, n));
        note.group.position.set(wide ? COL * 1.07 : 0, wide ? -0.24 : -0.3, 0.06);
      }
    },
  };
}

// ---------------------------------------------------------------- The heap

const HEADER = 16, SKIP = 4;
/** The width of one tile that holds one byte, with the space around it. */
export const T = 0.0575;

export function buildHeap(parent: THREE.Object3D) {
  const g = put(parent, new THREE.Group());
  const cells = 20 * 16;
  const tiles = new Tiles(g, cells + 17, T * 0.93, T * 1.05);
  const labels = new Map<string, Card>();
  const tray = box(g, mats.shellDark, [0, 0, -0.035], [1, 1, 0.02]);
  let j: Journey | undefined, wide = true;
  const base = REGIONS.find((r) => r.name === 'heap')!.from;

  const spot = (offset: number): V3 => {
    // A phone leaves out the first block, so the rest can be larger.
    const line = Math.floor(offset / 16) - (wide ? 0 : SKIP), second = wide && line >= 11;
    const x = ((offset % 16) - 7.5) * T + (wide ? (second ? 1 : -1) * (8 * T + 0.03) : 0);
    return [x, (((wide ? 11 : 20 - SKIP) - 1) / 2 - (second ? line - 11 : line)) * T * 1.24, 0];
  };
  const names = ['settings', 'your note', 'file name', 'free', 'history', 'new block', 'free'];
  const label = (key: string, at: number, text: string, size: number) => {
    const id = `${key}/${wide}`;
    let k = labels.get(id);
    if (!k) {
      // The rows are lower on a phone, so the words fill more of them.
      const big = wide ? 1 : 1.24;
      k = new Card(g, T * 15.9, T * big, 1100, (c) => {
        write(c, text.split('|')[0], 0.014, T * 0.78 * big, T * 0.86 * big);
        write(c, text.split('|')[1], T * 15.6, T * 0.78 * big, T * 0.82 * big, QUIET, SANS, 'right');
      });
      labels.set(id, k);
    }
    const a = spot(at - base - HEADER), b = spot(at - base - 1);
    k.group.position.set((a[0] + b[0]) / 2, a[1], 0.004);
    k.group.scale.setScalar(Math.max(0.001, size));
  };

  return {
    group: g,
    size: (landscape: boolean): [number, number] => (landscape ? [32 * T + 0.12, 11 * T * 1.24 + 0.05] : [16 * T + 0.06, (20 - SKIP) * T * 1.24 + 0.05]),
    prepare(journey: Journey) {
      j = journey;
      for (const k of labels.values()) k.remove();
      labels.clear();
    },
    pose(show: number, t: number, landscape: boolean) {
      g.visible = show > 0.001;
      if (!g.visible || !j) return;
      if (landscape !== wide) {
        wide = landscape;
        for (const k of labels.values()) k.group.visible = false;
      }
      const size = this.size(landscape);
      tray.scale.set(size[0] * ramp(show, 0, 0.6), size[1] * ramp(show, 0, 0.6), 1);
      const look = ramp(t, 2.2, 2.8) * (1 - ramp(t, 4, 4.6)), found = ramp(t, 4.6, 5.6);
      const copied = clamp((t - 6) / 2.6), freed = ramp(t, 9.2, 10), landed = ramp(t, 10.6, 11.6);
      const after = j.blocks.after;
      after.forEach((b, i) => {
        const isOld = b.at === j!.oldNote, isNew = b.at === j!.newNote, gap = j!.passed.some((p) => p.at === b.at);
        const enter = wide || i ? ramp(show, 0.2 + i * 0.05, 0.7 + i * 0.05) : 0;
        const was = isNew || i === after.length - 1;
        const free = (text: string) => `${text}|${b.size} bytes`;
        for (const k of ['a', 'b']) labels.get(`${i}${k}/${wide}`)?.group.scale.setScalar(0.001);
        if (isOld) label(`${i}${freed > 0.5 ? 'b' : 'a'}`, b.at, freed > 0.5 ? free('free again') : `${names[i]}|full: 16 of 16`, enter);
        else if (isNew) label(`${i}${found > 0.5 ? 'b' : 'a'}`, b.at, found > 0.5 ? free(names[i]) : 'free|plenty of room', enter);
        else if (gap) label(`${i}${look > 0.5 ? 'b' : 'a'}`, b.at, look > 0.5 ? 'too small|16 bytes, 32 needed' : free('free'), enter);
        else if (i < after.length - 1) label(`${i}a`, b.at, free(names[i]), enter);
        else label(`${i}${found > 0.5 ? 'b' : 'a'}`, b.at, 'free|the rest', enter * found);
        for (let n = 0; n < b.size; n++) {
          const o = b.at - base + n;
          if (o >= cells) break;
          const at = spot(o);
          const byte = j!.heapBytes[o];
          let glyph = byte > 31 && byte < 127 ? byte : 0, lit = 0, letter = 0, fade = b.used ? 0 : 1, scale = enter;
          if (isOld) {
            fade = freed;
            lit = 0.55 * (1 - freed);
            letter = 1;
          } else if (gap) lit = look * 0.7;
          else if (isNew) {
            const here = copied * 20 - n * 0.98;
            const arrive = n < 16 ? ramp(here, 1.4, 3) : n === 16 ? landed : 0;
            fade = 1 - found;
            if (arrive < 0.99) glyph = 0;
            lit = n < 16 ? 0.5 * arrive : n === 16 ? landed : 0;
            letter = 1;
          } else if (was) scale = 0;
          tiles.set(o, { at: [at[0], at[1], lit * 0.012], glyph, lit, letter, fade, size: scale });
        }
        for (let n = 1; n <= HEADER; n++) if (b.at - base - n < cells) tiles.set(b.at - base - n, { at: [0, 0, -9], glyph: 0, size: 0 });
      });
      // Copies in flight: the originals stay where they are.
      for (let n = 0; n < 17; n++) {
        const last = n === 16;
        const k = last ? landed : ramp(copied * 20 - n * 0.98, 0, 3);
        const to = spot(j.newNote - base + n), from = last ? ([to[0], to[1] + 0.3, 0.5] as V3) : spot(j.oldNote - base + n);
        const going = k > 0.001 && k < 0.99;
        tiles.set(cells + n, {
          at: [mix(from[0], to[0], k), mix(from[1], to[1], k), mix(from[2], to[2], k) + Math.sin(k * Math.PI) * 0.16 + 0.01],
          glyph: j.heapBytes[j.newNote - base + n], lit: 1, letter: 1, size: going ? (last ? 1.5 - k * 0.5 : 1) : 0,
        });
      }
      tiles.done();
    },
  };
}

// ---------------------------------------------------------------- The Software Lens

/** A dynamic memory chip opened up: its lid slides away and the silicon underneath waits to be entered. */
function openChip(stick: THREE.Group, chip: THREE.Mesh) {
  const w = 0.088, h = 0.098;
  const g = put(stick, new THREE.Group(), [chip.position.x, chip.position.y, 0.0125]);
  const plan = canvas(1024, 1140, (c) => {
    // Thirty-two banks in eight groups, each an unbroken field of cells.
    for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) {
      const x = 24 + i * 124, y = 24 + k * 274 + (k > 1 ? 24 : 0);
      c.fillStyle = 'rgba(0,0,255,.5)';
      c.fillRect(x, y, 112, 246);
      for (let a = 0; a < 14; a++) for (let b = 0; b < 24; b++) {
        c.fillStyle = 'rgba(255,0,0,.38)';
        c.fillRect(x + 3 + a * 7.7, y + 4 + b * 10, 6, 7.6);
      }
    }
  });
  const target: V3 = [0.013, 0.021, 0];
  const face = put(g, new THREE.Mesh(ringPlane(w, h, target[0], target[1]), dieMaterial(plan, 1, 4e-6)), [target[0], target[1], 0.0052]);
  const rim = signal(letterColor, 0.9, true);
  const frame = put(g, new THREE.Group(), [0, 0, 0.006]);
  for (const s of [-1, 1]) {
    box(frame, rim, [s * 0.0545, 0, 0], [0.0022, 0.1212, 0.002]).castShadow = false;
    box(frame, rim, [0, s * 0.0595, 0], [0.1112, 0.0022, 0.002]).castShadow = false;
  }
  return { group: g, face, frame, rim };
}

export function buildLens(parent: THREE.Object3D, clock: { value: number }) {
  const g = put(parent, new THREE.Group());
  const cards: Card[] = [];
  const thread = new Thread(g, clock, 0.0052, 'letter');
  const stage = put(g, new THREE.Group());
  const stick = memoryStick();
  const open = openChip(stick.group, stick.chips[0]);
  const lid = put(stick.group, new THREE.Group());
  box(lid, mats.epoxy, [0, 0, 0], [0.1, 0.11, 0.006], 0.002);
  put(stage, stick.group);
  stick.group.position.set(0, -STICK.h / 2, 0);
  const others = signal(dataColor, 0.32);
  const marks = stick.chips.map((c) => {
    const m = box(stick.group, others, [c.position.x, c.position.y - 0.066, 0.0085], [0.07, 0.005, 0.002]);
    m.castShadow = false;
    return m;
  });
  // Shut, the lid hides the silicon.
  const LID = 0.0156;
  let j: Journey | undefined, wide: boolean | undefined;

  // The stick on show is the one from the slot: it is pulled out there, then flies here and turns to face us.
  const home = new THREE.Vector3(), slot = new THREE.Vector3(), facing = new THREE.Quaternion();
  let size = 1;
  const place = (k: number) => {
    slot.set(STICKS[j!.home.stick], STICK.y, STICK.z + STICK.out + STICK.h / 2).sub(g.position);
    stage.position.lerpVectors(slot, home, k);
    // Swing out in front of the cards.
    stage.position.z += 0.8 * Math.sin(k * Math.PI);
    stage.quaternion.slerpQuaternions(STICK_TURN, facing, k);
    stage.scale.setScalar(mix(1, size, k));
  };

  const layout = (landscape: boolean) => {
    wide = landscape;
    for (const c of cards.splice(0)) c.remove();
    if (!j) return;
    const D = 1300;
    const heap = REGIONS.find((r) => r.name === 'heap')!;
    const frameNo = Math.floor(j.pa / 4096), page = Math.floor(j.va / 4096);
    const lead: THREE.Vector3[] = [];
    if (landscape) {
      // Read it downwards: code and the program's own view, then the page table, then the real stick.
      const code = new Card(g, 1.0, 0.7, D, (c) => {
        write(c, 'The code', 0.04, 0.07, 0.056, QUIET);
        c.fillStyle = 'rgba(255,0,0,.34)';
        c.fillRect(0, 0.138 + 8 * 0.0575 - 0.04, 1.0, 0.056);
        CODE.forEach((l, i) => write(c, l, 0.04, 0.138 + i * 0.0575, 0.0405, TEXT, MONO));
      });
      code.group.position.set(-0.52, 0.5, 0);
      const view = new Card(g, 0.98, 0.7, D, (c) => {
        write(c, "The program's view of memory", 0.04, 0.07, 0.056, QUIET);
        const rows: [string, string, number, number][] = [
          ['stack', hex(REGIONS[3].from), 0.1, 0.072], ['', '', 0.172, 0.062], ['heap', hex(heap.from), 0.234, 0.2], ['data', hex(REGIONS[1].from), 0.442, 0.072], ['code', hex(REGIONS[0].from), 0.522, 0.072],
        ];
        for (const [n, a, y, h] of rows) {
          if (!n) {
            write(c, 'nothing here', 0.49, y + 0.045, 0.04, QUIET, SANS, 'center');
            continue;
          }
          c.fillStyle = n === 'heap' ? 'rgba(255,0,0,.17)' : 'rgba(0,0,255,.12)';
          c.fillRect(0.04, y, 0.9, h);
          write(c, n, 0.065, y + 0.052, 0.052);
          write(c, a, 0.92, y + 0.05, 0.04, QUIET, MONO, 'right');
        }
        [...j!.text].forEach((ch, i) => write(c, ch, 0.09 + i * 0.049, 0.385, i === 16 ? 0.066 : 0.046, TEXT, MONO, 'center'));
        write(c, `address ${hex(j!.va)}`, 0.04, 0.662, 0.044, ACCENT, MONO);
      });
      view.group.position.set(0.51, 0.5, 0);
      const table = new Card(g, 1.36, 0.36, D, (c) => {
        write(c, 'The page table', 0.04, 0.07, 0.056, QUIET);
        write(c, 'the program says', 0.42, 0.07, 0.046, QUIET);
        write(c, 'it is really at', 1.32, 0.07, 0.046, QUIET, SANS, 'right');
        const y = 0.158;
        c.fillStyle = 'rgba(255,0,0,.34)';
        c.fillRect(0.02, y - 0.055, 1.32, 0.076);
        write(c, 'heap page', 0.04, y, 0.05, TEXT);
        write(c, hex(page), 0.42, y, 0.05, TEXT, MONO);
        write(c, hex(frameNo), 1.32, y, 0.05, TEXT, MONO, 'right');
        write(c, 'code page', 0.04, y + 0.075, 0.044, QUIET);
        write(c, hex(REGIONS[0].from / 4096), 0.42, y + 0.075, 0.042, QUIET, MONO);
        write(c, hex(j!.pages[0]), 1.32, y + 0.075, 0.042, QUIET, MONO, 'right');
        write(c, `the ${kindOf(j!.letter)}`, 0.04, y + 0.155, 0.05, TEXT);
        write(c, hex(j!.va), 0.42, y + 0.155, 0.05, ACCENT, MONO);
        write(c, hex(j!.pa), 1.32, y + 0.155, 0.05, ACCENT, MONO, 'right');
      });
      table.group.position.set(0, -0.07, 0);
      cards.push(code, view, table);
      home.set(0, -0.52, 0.02);
      size = 1.36;
      lead.push(code.point(0.62, 0.588), code.point(0.985, 0.588), code.point(1.02, 0.5), view.point(0.0, 0.452), view.point(0.09, 0.424), view.point(0.82, 0.424), view.point(0.91, 0.412),
        view.point(0.965, 0.45), view.point(1.0, 0.56), view.point(0.98, 0.74), table.point(1.41, 0.1), table.point(1.335, 0.146), table.point(1.4, 0.2), table.point(1.385, 0.32), table.point(1.26, 0.385));
    } else {
      const code = new Card(g, 1.2, 0.13, D, (c) => {
        write(c, CODE[8], 0.04, 0.088, 0.064, TEXT, MONO);
        write(c, 'the code', 1.16, 0.074, 0.052, QUIET, SANS, 'right');
      });
      code.group.position.set(0, 0.455, 0);
      const view = new Card(g, 1.2, 0.3, D, (c) => {
        write(c, "The program's view of memory", 0.04, 0.06, 0.052, QUIET);
        c.fillStyle = 'rgba(255,0,0,.17)';
        c.fillRect(0.04, 0.085, 1.12, 0.105);
        write(c, 'heap', 0.06, 0.155, 0.054);
        [...j!.text].forEach((ch, i) => write(c, ch, 0.23 + i * 0.053, 0.157, i === 16 ? 0.072 : 0.056, TEXT, MONO, 'center'));
        write(c, `address ${hex(j!.va)}`, 0.04, 0.262, 0.058, ACCENT, MONO);
      });
      view.group.position.set(0, 0.21, 0);
      const table = new Card(g, 1.2, 0.23, D, (c) => {
        write(c, 'The page table', 0.04, 0.06, 0.052, QUIET);
        write(c, `page ${hex(page)} is really ${hex(frameNo)}`, 0.04, 0.128, 0.056, TEXT);
        write(c, hex(j!.pa), 0.04, 0.2, 0.06, ACCENT, MONO);
      });
      table.group.position.set(0, -0.085, 0);
      cards.push(code, view, table);
      home.set(0, -0.385, 0.02);
      size = 0.9;
      lead.push(code.point(0.86, 0.115), code.point(1.12, 0.118), view.point(1.18, 0.06), view.point(1.14, 0.135), view.point(1.17, 0.23), table.point(1.17, 0.08), table.point(1.0, 0.178), table.point(0.66, 0.196), table.point(0.52, 0.25));
    }
    // On to the real chip.
    place(1);
    stage.updateMatrix();
    const chip = stick.chips[j.home.chip].position.clone().add(new THREE.Vector3(0, -STICK.h / 2, 0.012)).applyMatrix4(stage.matrix);
    const last = lead.at(-1)!;
    const bend = last.clone().lerp(chip, 0.5).add(new THREE.Vector3(0, 0.03, 0.05));
    for (const p of lead) p.z += 0.012;
    const top = chip.clone().add(new THREE.Vector3(0, 0.055 * size, 0.012));
    thread.route([...lead, bend, top], 2.4);
  };
  const sound = chime([1.4, 3], [2.5, 4], [3.6, 5], [4.8, 7], [5.9, 9]);

  return {
    group: g, open, stick: stick.group,
    prepare(journey: Journey) {
      j = journey;
      wide = undefined;
      const chip = stick.chips[j.home.chip];
      stick.chips.forEach((c) => (c.visible = c !== chip));
      for (const [i, m] of marks.entries()) m.material = i === j.home.chip ? signalLetter : others;
      open.group.position.set(chip.position.x, chip.position.y, 0.0125);
      lid.position.set(chip.position.x, chip.position.y, LID);
    },
    /** `out` brings everything on stage; `lift` opens the chip; `quiet` clears the cards away before the dive. */
    pose(c: { out: number; lift: number; quiet: number }, t: number, landscape: boolean) {
      g.visible = c.out > 0.001;
      if (!g.visible) return;
      if (wide !== landscape) layout(landscape);
      sound(t);
      stage.visible = c.out >= 0.5;
      place(ramp(c.out, 0.5, 1));
      cards.forEach((k, i) => {
        const s = ramp(c.out, 0.1 + i * 0.12, 0.6 + i * 0.12) * (1 - c.quiet);
        k.group.scale.setScalar(Math.max(0.001, s));
        k.group.visible = s > 0.002;
      });
      // It draws back along its path as the cards leave.
      thread.reach(clamp((t - 1.4) / 4.6) * ramp(c.out, 0.5, 1) * (1 - ramp(c.quiet, 0, 0.6)));
      open.rim.opacity = Math.max(ramp(t, 5.4, 5.9), ramp(c.lift, 0, 0.3));
      lid.position.z = LID + 0.05 * ramp(c.lift, 0, 0.6);
      lid.position.y = stick.chips[j!.home.chip].position.y + 0.2 * ramp(c.lift, 0.3, 1);
      lid.rotation.x = -0.9 * ramp(c.lift, 0.3, 1);
    },
  };
}
const signalLetter = signal(letterColor, 0.9);
