/**
 * The desktop computer. Units are 10 cm. The motherboard is a standard ATX board (305 x 244 mm) and
 * everything on it sits in board coordinates: x towards the front of the case, y up, z out towards the glass.
 */
import * as THREE from 'three';
import { dataColor, mats, mix, onTheme, printed, signal, theme } from './look';
import { bake, box, breathe, BLUE, canvas, copies, GREEN, mesh, MONO, put, ramp, RED, rod, seeded, sheet, tube, unitBox, type Spot, type V3 } from './kit';

const BOARD = { w: 2.44, h: 3.05 };
export const CPU: V3 = [0.98, 2.12, 0];
/** Where the graphics card sits in its slot. */
export const CARD: V3 = [-0.02, 1.2, 0.06];
export const STICKS = [1.64, 1.82];
/** `z` is where it sits in its slot, and `out` how far it is pulled to leave it. */
export const STICK = { w: 1.3335, h: 0.3125, y: 2.13, z: 0.06, out: 0.9 };
/** Standing in the slot, chips facing the processor. */
export const STICK_TURN = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));

type Pen = CanvasRenderingContext2D;

/** A wire that turns through 45 degrees, as board layout tools draw them. */
function wire(c: Pen, a: [number, number], b: [number, number], flip = false): void {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const k = Math.min(Math.abs(dx), Math.abs(dy));
  const sx = Math.sign(dx) * k, sy = Math.sign(dy) * k;
  c.beginPath();
  c.moveTo(...a);
  if (flip) c.lineTo(a[0] + sx, a[1] + sy);
  else c.lineTo(b[0] - sx, b[1] - sy);
  c.lineTo(...b);
  c.stroke();
}

function boardPrint(): THREE.Texture {
  const S = 820;
  return canvas(BOARD.w * S, BOARD.h * S, (c) => {
    const rand = seeded(11);
    c.setTransform(S, 0, 0, -S, 0, BOARD.h * S);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(255,0,0,.85)';
    const [cx, cy] = CPU;
    // Processor to memory: long, matched runs. The wiggles make every wire in a group the same length.
    c.lineWidth = 0.0045;
    for (let i = 0; i < 92; i++) {
      const y0 = cy - 0.21 + (i / 91) * 0.42, y1 = STICK.y - 0.6 + (i / 91) * 1.2;
      const x0 = cx + 0.22, x1 = 1.545 + (i % 2) * 0.09;
      const m = x0 + 0.06 + Math.abs(i - 45) * 0.0032;
      c.beginPath();
      c.moveTo(cx + 0.1, y0);
      c.lineTo(m, y0);
      const bend = Math.abs(y1 - y0) * 0.55;
      c.lineTo(m + bend, y1);
      const slack = Math.round((46 - Math.abs(i - 45)) / 9);
      let x = m + bend + 0.02;
      for (let k = 0; k < slack && x + 0.024 < x1; k++, x += 0.024) {
        c.lineTo(x, y1);
        c.lineTo(x + 0.004, y1 + 0.008);
        c.lineTo(x + 0.012, y1 + 0.008);
        c.lineTo(x + 0.016, y1);
      }
      c.lineTo(x1 + 0.3, y1);
      c.stroke();
    }
    // Processor to the graphics slot and to the chipset: pairs of wires side by side.
    c.lineWidth = 0.005;
    for (let i = 0; i < 32; i++) for (const o of [0, 0.009]) {
      const x = cx - 0.2 + i * 0.0125 + o;
      wire(c, [x, cy - 0.12], [0.6 + i * 0.026 + o, 1.2], true);
    }
    for (let i = 0; i < 8; i++) for (const o of [0, 0.009]) {
      c.beginPath();
      c.moveTo(cx + 0.15 + i * 0.02 + o, cy - 0.15);
      c.lineTo(cx + 0.15 + i * 0.02 + o, 1.66);
      c.lineTo(1.5 + i * 0.022 + o, 1.66 - 0.35 + i * 0.002);
      c.lineTo(1.5 + i * 0.022 + o, 0.95);
      c.lineTo(1.78 + i * 0.022 + o, 0.67);
      c.stroke();
    }
    // Everything else: bundles that share a direction, from one part of the board to another.
    const runs: [number, number, number, number, number][] = [
      [1.95, 0.55, 2.36, 0.85, 12], [1.95, 0.4, 2.3, 0.06, 14], [1.8, 0.4, 1.5, 0.06, 16], [1.7, 0.55, 0.9, 0.42, 14],
      [1.7, 0.6, 0.3, 0.3, 10], [0.1, 1.5, 0.5, 0.9, 10], [0.12, 1.9, 0.42, 1.3, 12], [1.95, 0.7, 2.36, 1.9, 10],
      [0.3, 0.25, 0.7, 0.06, 9], [0.2, 0.55, 0.1, 0.9, 6], [2.0, 0.95, 2.1, 1.35, 12], [1.2, 0.2, 1.7, 0.33, 8],
      [0.35, 1.1, 0.35, 0.6, 9], [2.36, 1.3, 2.05, 1.42, 7],
    ];
    c.lineWidth = 0.006;
    for (const [ax, ay, bx, by, n] of runs) {
      const flip = rand() > 0.5, across = Math.abs(bx - ax) > Math.abs(by - ay);
      for (let i = 0; i < n; i++) {
        const o = i * 0.014;
        wire(c, across ? [ax, ay + o] : [ax + o, ay], across ? [bx, by + o] : [bx + o, by], flip);
      }
    }
    // Wide copper areas that carry the processor's current.
    c.fillStyle = 'rgba(255,0,0,.34)';
    c.fillRect(0.5, 1.75, 0.28, 1.12);
    c.fillRect(0.7, 2.42, 0.62, 0.42);
    c.fillRect(1.96, 1.9, 0.44, 0.7);
    // Plated holes and pads. They cover the wires, whose edges would otherwise show through.
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = GREEN;
    for (let i = 0; i < 1500; i++) {
      const x = rand() * BOARD.w, y = rand() * BOARD.h;
      c.beginPath();
      c.arc(x, y, 0.0034 + rand() * 0.002, 0, 7);
      c.fill();
    }
    for (const [x, y] of HOLES) {
      c.beginPath();
      c.arc(x, y, 0.047, 0, 7);
      c.fill();
    }
    c.globalCompositeOperation = 'lighter';
    // White printed names, as on a real board. Drawn unflipped so they read correctly.
    c.setTransform(S, 0, 0, S, 0, 0);
    c.fillStyle = BLUE;
    c.strokeStyle = BLUE;
    c.lineWidth = 0.004;
    const say = (t: string, x: number, y: number, size = 0.036) => {
      c.font = `500 ${size}px ${MONO}`;
      c.fillText(t, x, BOARD.h - y);
    };
    say('DIMM_A1  A2  B1  B2', 1.53, 1.375, 0.03);
    say('PCIE_1  x16', 1.5, 1.165);
    say('PCIE_2  x4', 1.5, 0.405);
    say('BIOS', 1.53, 0.235, 0.03);
    say('BAT', 1.17, 0.12, 0.03);
    say('AUDIO', 0.2, 0.68);
    say('USB', 1.0, 0.13, 0.03);
    say('ATX_PWR', 2.13, 2.62, 0.03);
    say('M2_1', 0.47, 1.5, 0.03);
    say('CPU', 0.79, 1.82, 0.03);
    for (let i = 0; i < 120; i++) say(`${'RCLQU'[i % 5]}${100 + i * 3}`, rand() * 2.3, rand() * 2.9 + 0.06, 0.017);
    c.strokeRect(1.66, BOARD.h - 0.86, 0.58, 0.58);
    c.beginPath();
    c.arc(1.3, BOARD.h - 0.25, 0.125, 0, 7);
    c.stroke();
  });
}

const HOLES: [number, number][] = [
  [0.1, 2.94], [1.24, 2.97], [2.34, 2.94], [0.1, 1.1], [1.55, 1.27], [2.34, 1.27], [0.1, 0.1], [1.24, 0.07], [2.34, 0.1],
];

/** The words on a chip's lid. */
function marking(lines: string[]): THREE.Texture {
  return canvas(256, 256, (c) => {
    c.fillStyle = RED;
    lines.forEach((l, i) => {
      c.font = `500 ${i ? 24 : 34}px ${MONO}`;
      c.fillText(l, 26, 80 + i * 40);
    });
    c.beginPath();
    c.arc(34, 226, 9, 0, 7);
    c.fill();
  });
}
const chipInk = { base: ['#0d0f12', '#2b2521'], r: ['#6f7883', '#b5a58f'], g: ['#fff', '#fff'], b: ['#000', '#000'] } as { base: [string, string]; r: [string, string]; g: [string, string]; b: [string, string] };

/** A black chip with legs or hidden contacts and a printed top. */
function chip(parent: THREE.Object3D, at: V3, w: number, h: number, words: string[], legs = false): void {
  box(parent, mats.epoxy, [at[0], at[1], at[2] + 0.009], [w, h, 0.014], 0.003);
  sheet(parent, printed(marking(words), chipInk, { rough: 0.5 }), [at[0], at[1], at[2] + 0.0165], w * 0.94, h * 0.94);
  if (!legs) return;
  const spots: Spot[] = [];
  const n = Math.floor(h / 0.0127);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) spots.push({ at: [at[0] + s * (w / 2 + 0.006), at[1] - h / 2 + (i + 0.5) * (h / n), at[2] + 0.004], size: [0.016, 0.005, 0.004] });
  copies(parent, unitBox, mats.solder, spots);
}

function smallParts(board: THREE.Object3D): void {
  const rand = seeded(5);
  const caps: Spot[] = [], resistors: Spot[] = [], ends: Spot[] = [];
  const add = (x: number, y: number, kind: number, up: boolean) => {
    const [l, w, h] = kind ? [0.016, 0.008, 0.008] : [0.016, 0.008, 0.0045];
    (kind ? caps : resistors).push({ at: [x, y, h / 2], size: up ? [w, l * 0.62, h] : [l * 0.62, w, h] });
    for (const s of [-1, 1]) ends.push({ at: [x + (up ? 0 : s * l * 0.4), y + (up ? s * l * 0.4 : 0), h / 2], size: up ? [w, l * 0.22, h * 1.04] : [l * 0.22, w, h * 1.04] },
      // The pad it is soldered to, a little larger than its foot.
      { at: [x + (up ? 0 : s * l * 0.5), y + (up ? s * l * 0.5 : 0), 0.0003], size: up ? [w * 1.3, l * 0.4, 0.0006] : [l * 0.4, w * 1.3, 0.0006] });
  };
  // Neat rows near the parts they serve, then a scatter.
  const rows: [number, number, number, boolean, number][] = [
    [0.8, 1.86, 22, false, 0.017], [0.8, 1.84, 22, false, 0.017], [1.26, 1.92, 22, true, 0.017], [0.55, 1.29, 34, false, 0.026], [1.68, 0.9, 20, false, 0.026],
    [1.62, 0.32, 10, true, 0.03], [2.22, 0.3, 16, true, 0.03], [2.14, 1.95, 18, true, 0.024], [0.3, 0.62, 12, false, 0.02], [1.9, 1.38, 12, false, 0.026], [0.42, 1.36, 14, true, 0.024],
  ];
  for (const [x, y, n, up, gap] of rows) for (let i = 0; i < n; i++) add(x + (up ? 0 : i * gap), y + (up ? i * gap : 0), i % 3 ? 1 : 0, up);
  for (let i = 0; i < 420; i++) {
    const x = 0.32 + rand() * 2.0, y = 0.12 + rand() * 2.8;
    if ((Math.abs(x - CPU[0]) < 0.3 && Math.abs(y - CPU[1]) < 0.3) || (x > 1.5 && x < 1.9 && y > 1.35)) continue;
    const kind = rand() > 0.45 ? 1 : 0, up = rand() > 0.5;
    // The diode and the crystal stand here.
    if ((Math.abs(x - 2.2) < 0.06 && Math.abs(y - 2.62) < 0.05) || (Math.abs(x - 1.62) < 0.06 && Math.abs(y - 0.72) < 0.09)) continue;
    add(Math.round(x * 50) / 50, Math.round(y * 50) / 50, kind, up);
  }
  copies(board, unitBox, mats.ceramicPart, caps);
  copies(board, unitBox, mats.resistor, resistors);
  copies(board, unitBox, mats.solder, ends);

  // Tall round capacitors, and the inductors that smooth the processor's supply.
  const cans: V3[] = [];
  for (let i = 0; i < 6; i++) cans.push([0.84 + i * 0.085, 2.47, 0]);
  for (let i = 0; i < 5; i++) cans.push([0.69, 1.8 + i * 0.09, 0]);
  cans.push([2.18, 1.72, 0], [2.18, 1.62, 0], [0.42, 0.52, 0], [0.5, 0.52, 0], [0.2, 0.5, 0], [0.2, 0.41, 0], [0.2, 0.32, 0], [2.24, 2.75, 0], [0.62, 0.92, 0], [0.72, 0.92, 0]);
  const g = new THREE.CylinderGeometry(0.031, 0.031, 0.08, 20), top = new THREE.CylinderGeometry(0.027, 0.03, 0.006, 20);
  copies(board, g, mats.steel, cans.map(([x, y]) => ({ at: [x, y, 0.045], turn: [Math.PI / 2, 0, 0] })));
  copies(board, top, mats.bookA, cans.map(([x, y]) => ({ at: [x, y, 0.087], turn: [Math.PI / 2, 0, 0] })));
  for (let i = 0; i < 7; i++) box(board, mats.inductor, [0.6, 1.8 + i * 0.105, 0.04], [0.1, 0.088, 0.075], 0.008);
  for (let i = 0; i < 6; i++) box(board, mats.inductor, [0.84 + i * 0.105, 2.58, 0.04], [0.088, 0.1, 0.075], 0.008);
}

function ports(board: THREE.Object3D): void {
  const metal = mats.steel, dark = mats.plastic;
  const port = (y: number, h: number, z: number, d: number) => {
    box(board, metal, [0.06, y, z], [0.36, h, d], 0.006);
    box(board, dark, [-0.121, y, z], [0.004, h * 0.72, d * 0.55]);
  };
  for (const y of [2.78, 2.6, 2.36, 2.14]) {
    port(y, 0.145, 0.075, 0.075);
    port(y, 0.145, 0.165, 0.075);
  }
  port(1.93, 0.16, 0.13, 0.25);
  for (const y of [1.7, 1.57, 1.44]) for (const z of [0.08, 0.2]) rod(board, metal, [-0.02, y, z], 0.045, 0.24, [0, 0, Math.PI / 2]);
}

function slot(board: THREE.Object3D, x: number, y: number, len: number): void {
  box(board, mats.plastic, [x + len / 2, y, 0.055], [len, 0.075, 0.11], 0.006);
  box(board, mats.epoxy, [x + len / 2, y, 0.1105], [len * 0.97, 0.018, 0.002]);
  const pins: Spot[] = [];
  for (let i = 0; i < len / 0.01 - 3; i++) for (const s of [-1, 1]) pins.push({ at: [x + 0.015 + i * 0.01, y + s * 0.0105, 0.109], size: [0.004, 0.004, 0.006] });
  copies(board, unitBox, mats.gold, pins);
  // The bar that a notch in the card fits over, and on a long slot the latch that holds the card's far end.
  box(board, mats.plastic, [x + 0.128, y, 0.1125], [0.019, 0.03, 0.004]);
  if (len > 0.5) box(board, mats.shellDark, [x + len + 0.022, y, 0.075], [0.04, 0.05, 0.15], 0.008);
}

/** Fan with curved, twisted blades. Its axis is z. */
function fan(parent: THREE.Object3D, at: V3, size: number, turn: V3 = [0, 0, 0], thick = 0.25): THREE.Object3D {
  const g = put(parent, new THREE.Group(), at, turn);
  const r = size / 2;
  const shape = new THREE.Shape();
  const c = r * 0.14;
  shape.moveTo(-r + c, -r).lineTo(r - c, -r).quadraticCurveTo(r, -r, r, -r + c).lineTo(r, r - c).quadraticCurveTo(r, r, r - c, r).lineTo(-r + c, r).quadraticCurveTo(-r, r, -r, r - c).lineTo(-r, -r + c).quadraticCurveTo(-r, -r, -r + c, -r);
  shape.holes.push(new THREE.Path().absarc(0, 0, r * 0.95, 0, Math.PI * 2, true));
  for (const x of [-1, 1]) for (const y of [-1, 1]) shape.holes.push(new THREE.Path().absarc(x * r * 0.86, y * r * 0.86, r * 0.045, 0, Math.PI * 2, true));
  const body = new THREE.ExtrudeGeometry(shape, { depth: thick - 0.012, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.006, bevelSegments: 1, curveSegments: 40 });
  mesh(g, body.translate(0, 0, -thick / 2 + 0.006), mats.shellDark);
  for (let i = 0; i < 4; i++) box(g, mats.shellDark, [Math.cos(i * 1.571 + 0.5) * r * 0.6, Math.sin(i * 1.571 + 0.5) * r * 0.6, -thick * 0.42], [r * 0.75, 0.03, 0.03], 0, [0, 0, i * 1.571 + 0.5]);
  const spin = put(g, new THREE.Group());
  rod(spin, mats.fan, [0, 0, 0.01], r * 0.34, thick * 0.8, [Math.PI / 2, 0, 0], 40);
  rod(spin, mats.steel, [0, 0, 0.01 + thick * 0.402], r * 0.17, 0.004, [Math.PI / 2, 0, 0], 32);
  // One blade: a strip that sweeps forward and flattens towards its tip.
  const pos: number[] = [], idx: number[] = [];
  const N = 10, M = 5;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const u = i / N, v = j / M - 0.5;
    const rr = r * (0.32 + 0.6 * u), a = v * (0.62 + 0.1 * u) + u * u * 0.42;
    pos.push(Math.cos(a) * rr, Math.sin(a) * rr, v * thick * (0.95 - 0.4 * u) + Math.cos(v * 3) * 0.02);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const p = i * (M + 1) + j;
    idx.push(p, p + M + 1, p + 1, p + 1, p + M + 1, p + M + 2);
  }
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  blade.setIndex(idx);
  blade.computeVertexNormals();
  const two = mats.fan.clone();
  two.side = THREE.DoubleSide;
  two.color = mats.fan.color;
  copies(spin, blade, two, Array.from({ length: 9 }, (_, i) => ({ at: [0, 0, 0], turn: [0, 0, (i * Math.PI * 2) / 9] })));
  g.userData.spin = spin;
  return g;
}

/** A memory stick standing in its slot. Local axes: x along the stick, y away from the slot, z out of the chips. */
export function memoryStick(): { group: THREE.Group; chips: THREE.Mesh[] } {
  const g = new THREE.Group();
  const { w, h } = STICK;
  const print = canvas(2048, 480, (c) => {
    const rand = seeded(23);
    const k = 2048 / w;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.strokeStyle = 'rgba(255,0,0,.8)';
    c.lineWidth = 0.0026;
    for (let i = 0; i < 8; i++) for (let n = 0; n < 11; n++) {
      const x = 0.055 + (i + (i > 3 ? 1 : 0)) * 0.1365 + n * 0.0085;
      wire(c, [x, 0.19], [0.03 + (i * 11 + n) * 0.0145, 0.285], n % 2 === 0);
    }
    for (let n = 0; n < 9; n++) wire(c, [0.03, 0.026 + n * 0.0038], [1.3, 0.026 + n * 0.0038]);
    c.fillStyle = GREEN;
    // 144 contacts on each side, with the key notch just off centre so the stick only fits one way round.
    for (let i = 0; i < 144; i++) if (i < 71 || i > 74) c.fillRect(0.0215 + i * 0.0090, h - 0.029, 0.0062, 0.026);
    for (let i = 0; i < 260; i++) {
      c.beginPath();
      c.arc(rand() * w, rand() * 0.27, 0.0017, 0, 7);
      c.fill();
    }
    c.fillStyle = BLUE;
    c.font = `500 0.017px ${MONO}`;
    c.fillText('16 GB', 0.62, 0.05);
  });
  const face = printed(print, { base: ['#0b1712', '#4f6a48'], r: ['#16332a', '#6d8a5e'], g: ['#dcab4c', '#e2b252'], b: ['#8d99a3', '#f2e6cb'] }, { metalG: 1, bump: 0.6, rough: 0.45 });
  box(g, mats.substrate, [0, h / 2, 0], [w, h, 0.0125]);
  sheet(g, face, [0, h / 2, 0.0064], w, h);
  sheet(g, face, [0, h / 2, -0.0064], w, h, [0, Math.PI, 0]);
  const words = printed(marking(['16Gb x8', 'DRAM', '2G x 8']), chipInk, { rough: 0.42 });
  const chips: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const x = -w / 2 + 0.1 + (i + (i > 3 ? 1 : 0)) * 0.1365 + 0.0;
    const c = box(g, mats.epoxy, [x, h * 0.6, 0.0118], [0.1, 0.11, 0.0105], 0.002);
    sheet(g, words, [x, h * 0.6, 0.0172], 0.094, 0.104);
    chips.push(c);
  }
  // The stick's own power chip and its small helper parts.
  box(g, mats.epoxy, [0.017, h * 0.6, 0.0105], [0.05, 0.05, 0.008], 0.002);
  box(g, mats.inductor, [0.017, h * 0.84, 0.0125], [0.032, 0.032, 0.012], 0.002);
  box(g, mats.inductor, [0.017, h * 0.36, 0.0125], [0.032, 0.032, 0.012], 0.002);
  const bits: Spot[] = [];
  for (let i = 0; i < 90; i++) bits.push({ at: [-w / 2 + 0.05 + i * 0.0138, h * (i % 2 ? 0.355 : 0.335), 0.0085], size: [0.0045, 0.009, 0.004] });
  copies(g, unitBox, mats.ceramicPart, bits);
  return { group: g, chips };
}

/** The card in three layers: a plate on its back, the board, and the cooler, which lifts off for a closer look. */
function graphicsCard(): THREE.Group {
  const g = new THREE.Group(), board = put(g, new THREE.Group()), cooler = put(g, new THREE.Group());
  Object.assign(g.userData, { board, cooler });
  // Board coordinates: x along the card, y through its thickness (fans face down), z out from the motherboard.
  const len = 2.75, deep = 1.25;
  box(board, mats.substrate, [len / 2, 0, deep / 2 + 0.05], [len, 0.016, deep]);
  const back = printed(canvas(2048, 930, (c) => {
    c.fillStyle = 'rgba(255,0,0,.5)';
    for (let i = 0; i < 26; i++) c.fillRect(1280 + i * 24, 120, 9, 690);
    c.strokeStyle = 'rgba(255,0,0,.55)';
    c.lineWidth = 5;
    for (let i = 0; i < 7; i++) c.strokeRect(80 + i * 26, 80 + i * 26, 1120 - i * 52, 770 - i * 52);
  }), { base: ['#1a1f26', '#e9dbc0'], r: ['#0a0c0f', '#a98d66'], g: ['#fff', '#fff'], b: ['#fff', '#fff'] }, { rough: 0.38, metalness: 0.35 });
  box(g, mats.shroud, [len / 2, 0.028, deep / 2 + 0.05], [len, 0.024, deep], 0.01);
  mesh(g, new THREE.PlaneGeometry(len * 0.98, deep * 0.96), back, [len / 2, 0.0405, deep / 2 + 0.05], [-Math.PI / 2, 0, 0]);
  // Fin stack, visible from the side, inside a frame.
  const fins: Spot[] = [];
  for (let i = 0; i < 150; i++) fins.push({ at: [0.12 + i * 0.0168, -0.16, deep / 2 + 0.05], size: [0.0045, 0.25, deep * 0.93] });
  copies(cooler, unitBox, mats.aluminium, fins);
  for (const z of [0.4, 0.62, 0.84, 1.06]) rod(cooler, mats.copper, [len / 2, -0.12, z], 0.03, len * 0.93, [0, 0, Math.PI / 2], 14);
  for (const y of [-0.045, -0.3]) box(cooler, mats.shroud, [len / 2, y, deep + 0.055], [len, y > -0.1 ? 0.06 : 0.1, 0.04], 0.015);
  for (const x of [0.03, len * 0.34, len * 0.67, len - 0.03]) box(cooler, mats.shroud, [x, -0.17, deep + 0.05], [0.07, 0.3, 0.05], 0.014, [0, 0, 0.25]);
  box(cooler, mats.shroud, [len / 2, -0.35, deep / 2 + 0.05], [len, 0.05, deep], 0.02);
  const fans = [0.5, 1.37, 2.24].map((x) => fan(cooler, [x, -0.385, deep / 2 + 0.05], 0.86, [Math.PI / 2, 0, 0], 0.09));
  g.userData.fans = fans;
  // Metal bracket at the back of the case, contacts, and the power plug.
  box(board, mats.steel, [-0.02, -0.14, 0.68], [0.02, 0.42, 1.28]);
  const pins: Spot[] = [];
  for (let i = 0; i < 82; i++) pins.push({ at: [0.575 + i * 0.0104, 0, 0.03], size: [0.007, 0.018, 0.045] });
  copies(board, unitBox, mats.gold, pins);
  box(board, mats.plastic, [1.95, 0.0, deep + 0.09], [0.2, 0.09, 0.1], 0.008);
  return g;
}

/** Tower cooler: a copper base, heat pipes, and a stack of thin fins with a fan pushing air through. */
function cooler(): THREE.Group {
  const g = new THREE.Group();
  const fins: Spot[] = [];
  for (let i = 0; i < 46; i++) fins.push({ at: [0, 0, 0.42 + i * 0.0235], size: [0.52, 1.2, 0.005] });
  copies(g, unitBox, mats.aluminium, fins);
  box(g, mats.shroud, [0, 0, 1.525], [0.54, 1.22, 0.03], 0.012);
  box(g, mats.copper, [0, 0, 0.1], [0.42, 0.42, 0.05], 0.01);
  box(g, mats.aluminium, [0, 0, 0.15], [0.44, 0.5, 0.05], 0.01);
  for (const x of [-0.13, -0.045, 0.045, 0.13]) for (const s of [-1, 1]) {
    const y = s * (0.3 + Math.abs(x) * 0.9);
    tube(g, mats.copper, [[x, 0, 0.12], [x, s * 0.16, 0.12], [x * 1.4, y * 0.92, 0.2], [x * 1.4, y, 0.34], [x * 1.4, y, 0.8], [x * 1.4, y, 1.56]], 0.03, 12);
    // The closed end of the pipe, which stands out of the last fin.
    mesh(g, new THREE.SphereGeometry(0.031, 20, 12), mats.copper, [x * 1.4, y, 1.555]);
  }
  box(g, mats.steel, [0, 0, 0.19], [0.1, 0.95, 0.025], 0.008);
  bake(g);
  g.userData.fans = [fan(g, [0.4, 0, 0.98], 1.2, [0, Math.PI / 2, 0])];
  return g;
}

function cables(inside: THREE.Object3D): void {
  // 24 wires from the board's edge, over the tray and out of sight behind it.
  for (let i = 0; i < 24; i++) {
    const y = 1.97 + Math.floor(i / 2) * 0.042, z = 0.09 + (i % 2) * 0.045;
    tube(inside, mats.cable, [[2.36, y, z], [2.44, y, z + 0.13], [2.56, y, z + 0.17], [2.68, y + 0.01, z + 0.06], [2.72, y + 0.01, -0.2]], 0.0185, 6);
  }
  for (let i = 0; i < 8; i++) {
    const x = 0.5 + Math.floor(i / 2) * 0.042, z = 0.08 + (i % 2) * 0.042;
    tube(inside, mats.cable, [[x, 2.93, z], [x, 3.0, z + 0.07], [x, 3.12, z + 0.04], [x, 3.2, -0.15]], 0.0185, 6);
  }
  for (let i = 0; i < 12; i++) {
    const x = 1.83 + (i % 6) * 0.036, z = 1.52 + Math.floor(i / 6) * 0.036;
    tube(inside, mats.cable, [[x, 1.17, z], [x + 0.02, 1.17, z + 0.1], [x + 0.35, 1.05, z + 0.14], [x + 0.85, 0.75, z - 0.1], [2.76 + (i % 6) * 0.018, 0.42, 0.34], [2.68 + (i % 6) * 0.016, 0.16, -0.12]], 0.0165, 6);
  }
}

const lightStrip = new THREE.MeshBasicMaterial();

export async function buildComputer() {
  const group = new THREE.Group();
  const inside = put(group, new THREE.Group());

  /** Everything that can be lifted away or taken apart, by name. Each is joined into as few meshes as possible by itself. */
  const pieces: Record<string, THREE.Object3D> = {};
  const piece = (name: string, parent: THREE.Object3D = inside) => (pieces[name] = put(parent, new THREE.Group()));

  // --- The board and everything that never moves on it
  const board = piece('board');
  const face = printed(boardPrint(),
    { base: ['#0a1216', '#6f8159'], r: ['#8a5230', '#93a274'], g: ['#d3a24a', '#dcae55'], b: ['#8794a0', '#f3e7cc'] },
    { metalG: 1, metalR: 0.55, bump: 1.1, rough: 0.5 });
  box(board, mats.substrate, [BOARD.w / 2, BOARD.h / 2, -0.0085], [BOARD.w, BOARD.h, 0.016]);
  sheet(board, face, [BOARD.w / 2, BOARD.h / 2, 0], BOARD.w, BOARD.h);
  smallParts(board);
  ports(board);
  // The cover over the ports.
  const cover = piece('cover');
  box(cover, mats.shroud, [0.22, 2.24, 0.3], [0.44, 1.5, 0.04], 0.018);
  box(cover, mats.shroud, [0.42, 2.24, 0.16], [0.04, 1.5, 0.28], 0.012);
  for (const [x, y] of HOLES) {
    rod(board, mats.steel, [x, y, 0.012], 0.036, 0.022, [Math.PI / 2, 0, 0], 20);
    box(board, mats.plastic, [x, y, 0.0235], [0.036, 0.007, 0.002], 0, [0, 0, x * 7]);
    box(board, mats.plastic, [x, y, 0.0235], [0.007, 0.036, 0.002], 0, [0, 0, x * 7]);
  }
  // Heatsinks over the voltage regulators.
  const sinks = piece('sinks');
  const ridged = (x: number, y: number, w: number, h: number, across: boolean) => {
    box(sinks, mats.aluminium, [x, y, 0.09], [w, h, 0.14], 0.012);
    const n = Math.floor((across ? w : h) / 0.045);
    for (let i = 0; i < n; i++) {
      const o = (i + 0.5) / n - 0.5;
      box(sinks, mats.aluminium, [x + (across ? o * w * 0.94 : 0), y + (across ? 0 : o * h * 0.94), 0.22], across ? [0.018, h * 0.94, 0.16] : [w * 0.94, 0.018, 0.16], 0.004);
    }
  };
  ridged(0.5, 2.13, 0.13, 0.92, false);
  ridged(1.12, 2.77, 0.74, 0.14, true);
  // Memory slots
  for (let i = 0; i < 4; i++) {
    const x = 1.55 + i * 0.09;
    box(board, i % 2 ? mats.plastic : mats.plasticPale, [x, STICK.y, 0.045], [0.058, 1.42, 0.09], 0.006);
    box(board, mats.epoxy, [x, STICK.y, 0.0905], [0.014, 1.34, 0.002]);
    for (const s of [-1, 1]) box(board, mats.plasticPale, [x, STICK.y + s * 0.725, 0.09], [0.05, 0.05, 0.17], 0.01);
  }
  slot(board, 0.55, 1.2, 0.89);
  slot(board, 0.55, 0.44, 0.89);
  slot(board, 0.55, 0.84, 0.25);
  // Chipset under its own flat heatsink
  const hub = piece('chipset');
  box(hub, mats.aluminium, [1.95, 0.57, 0.05], [0.52, 0.52, 0.08], 0.02);
  for (let i = 0; i < 5; i++) box(hub, mats.shellDark, [1.95 + (i - 2) * 0.09, 0.57, 0.0905], [0.012, 0.42, 0.003], 0, [0, 0, -0.5]);
  // Coin battery, firmware chip, clock crystal, sound chip, network chip
  rod(board, mats.plastic, [1.3, 0.25, 0.02], 0.115, 0.04, [Math.PI / 2, 0, 0], 40);
  rod(piece('battery'), mats.aluminium, [1.3, 0.25, 0.035], 0.1, 0.032, [Math.PI / 2, 0, 0], 48);
  chip(board, [1.6, 0.19, 0], 0.05, 0.05, ['FLASH', '32 MB'], true);
  box(board, mats.steel, [1.62, 0.72, 0.017], [0.047, 0.114, 0.034], 0.016);
  box(board, mats.steel, [1.62, 0.72, 0.003], [0.055, 0.122, 0.006], 0.003);
  chip(board, [0.32, 0.44, 0], 0.07, 0.07, ['AUDIO'], true);
  chip(board, [0.38, 1.36, 0], 0.08, 0.08, ['NETWORK', '2.5G']);
  chip(board, [2.1, 1.5, 0], 0.09, 0.09, ['SUPER', 'I/O'], true);
  chip(board, [0.62, 2.62, 0], 0.06, 0.06, ['PWM', '14 PH']);
  // The Wi-Fi module: a small card under a metal lid, with two gold sockets for its aerials.
  box(board, mats.substrate, [0.36, 1.62, 0.03], [0.22, 0.3, 0.008]);
  box(board, mats.steel, [0.36, 1.59, 0.04], [0.17, 0.2, 0.014], 0.004);
  for (const x of [0.32, 0.4]) rod(board, mats.gold, [x, 1.725, 0.038], 0.011, 0.012, [Math.PI / 2, 0, 0], 16);
  // A diode beside the power plug. The pale band marks the end the current leaves by.
  box(board, mats.epoxy, [2.2, 2.62, 0.013], [0.045, 0.027, 0.02], 0.003);
  box(board, mats.plasticPale, [2.214, 2.62, 0.0135], [0.007, 0.0272, 0.0205]);
  for (const x of [-1, 1]) box(board, mats.solder, [2.2 + x * 0.026, 2.62, 0.004], [0.014, 0.018, 0.006]);
  // Power, drive and front panel connectors
  box(board, mats.plasticPale, [2.33, 2.2, 0.07], [0.1, 0.53, 0.14], 0.008);
  box(board, mats.plastic, [0.56, 2.93, 0.07], [0.19, 0.1, 0.14], 0.008);
  for (const y of [0.68, 0.84, 1.0]) box(board, mats.plastic, [2.35, y, 0.05], [0.16, 0.13, 0.09], 0.008);
  for (const [x, n] of [[0.35, 9], [0.95, 9], [1.85, 10], [2.12, 6]] as const) {
    const pins: Spot[] = [];
    for (let i = 0; i < n; i++) for (const y of [0.05, 0.075]) pins.push({ at: [x + i * 0.0254, y, 0.05], size: [0.0064, 0.0064, 0.09] });
    box(board, mats.plastic, [x + (n - 1) * 0.0127, 0.0625, 0.012], [n * 0.0254, 0.05, 0.024]);
    copies(board, unitBox, mats.gold, pins);
  }
  // Solid-state drive, lying flat in its own slot
  const drive = put(piece('ssd'), new THREE.Group(), [0.72, 0.265, 0.026]);
  box(drive, mats.substrate, [0, 0, 0], [0.8, 0.22, 0.008]);
  chip(drive, [-0.22, 0, 0.004], 0.13, 0.13, ['CONTROLLER']);
  for (const x of [0.02, 0.2]) chip(drive, [x, 0, 0.004], 0.14, 0.18, ['FLASH', '1 TB']);
  box(board, mats.plastic, [0.3, 0.265, 0.025], [0.06, 0.24, 0.05], 0.004);
  // A second drive slot, under its own metal cover
  box(piece('plate'), mats.aluminium, [0.98, 1.475, 0.04], [0.84, 0.23, 0.05], 0.012);
  rod(board, mats.steel, [1.13, 0.265, 0.025], 0.028, 0.035, [Math.PI / 2, 0, 0], 16);
  // The processor's socket: a metal frame around a bed of contacts
  const [cx, cy] = CPU;
  box(board, mats.plastic, [cx, cy, 0.012], [0.5, 0.52, 0.024], 0.006);
  for (const s of [-1, 1]) {
    box(board, mats.steel, [cx + s * 0.235, cy, 0.036], [0.05, 0.54, 0.02], 0.006);
    box(board, mats.steel, [cx, cy + s * 0.245, 0.036], [0.5, 0.05, 0.02], 0.006);
    for (const v of [-1, 1]) rod(board, mats.steel, [cx + s * 0.375, cy + v * 0.375, 0.03], 0.03, 0.06, [Math.PI / 2, 0, 0], 16);
  }
  tube(board, mats.steel, [[cx + 0.29, cy - 0.24, 0.03], [cx + 0.29, cy + 0.1, 0.03], [cx + 0.29, cy + 0.27, 0.04], [cx + 0.33, cy + 0.29, 0.05]], 0.0075, 8);
  const contacts: Spot[] = [];
  for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) if (Math.abs(i - 19.5) > 6 || Math.abs(j - 19.5) > 6) contacts.push({ at: [cx + (i - 19.5) * 0.0094, cy + (j - 19.5) * 0.0094, 0.025], size: [0.0042, 0.0042, 0.003] });
  copies(board, unitBox, mats.gold, contacts);
  for (const p of Object.values(pieces)) bake(p);

  await breathe();
  // --- Parts that lift out
  const cool = (pieces.cooler = put(inside, cooler(), [cx, cy, 0]));
  const sticks = STICKS.map((x) => {
    const s = memoryStick();
    put(inside, s.group, [x, STICK.y, STICK.z]).quaternion.copy(STICK_TURN);
    return s;
  });
  pieces['memory-stick'] = sticks[1].group;
  pieces.stick = sticks[0].group;
  const card = (pieces['graphics-card'] = put(inside, graphicsCard(), CARD));

  await breathe();
  // --- The case
  const shell = put(group, new THREE.Group()), loose: THREE.Object3D[] = [];
  /** A part of the case that comes away. */
  const panel = (name: string) => {
    const p = piece(name);
    loose.push(p);
    return p;
  };
  const roof = panel('roof'), front = panel('front'), rear = panel('rear'), floor = panel('shroud');
  const X0 = -0.2, X1 = 4.1, Y0 = -1.25, Y1 = 3.5, Z0 = -0.35, Z1 = 1.86;
  const mx = (X0 + X1) / 2, my = (Y0 + Y1) / 2, mz = (Z0 + Z1) / 2, W = X1 - X0, H = Y1 - Y0, D = Z1 - Z0;
  box(roof, mats.shell, [mx, Y1, mz], [W, 0.05, D], 0.02);
  box(shell, mats.shell, [mx, Y0, mz], [W, 0.05, D], 0.02);
  box(shell, mats.shell, [mx, my, Z0], [W, H, 0.03]);
  box(shell, mats.shellDark, [mx, my, -0.06], [W - 0.1, H - 0.1, 0.025]);
  for (const [y, h] of [[2.2, 0.62], [1.0, 0.62], [0.15, 0.4]]) {
    box(shell, mats.epoxy, [2.72, y, -0.046], [0.2, h, 0.006], 0.002);
    for (let i = 0; i < 9; i++) box(shell, mats.plastic, [2.72, y - h / 2 + ((i + 0.5) * h) / 9, -0.04], [0.2, h / 11, 0.008]);
  }
  for (let i = 0; i < 5; i++) box(shell, mats.epoxy, [3.05 + i * 0.13, 3.0, -0.046], [0.05, 0.5, 0.004], 0.002);
  for (const y of [1.55, 0.5]) {
    box(shell, mats.shell, [3.22, y, -0.03], [0.62, 0.86, 0.06], 0.02);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) rod(shell, mats.steel, [3.22 + sx * 0.24, y + sy * 0.36, 0.005], 0.026, 0.02, [Math.PI / 2, 0, 0], 16);
  }
  // Vents in the roof
  const vents: Spot[] = [];
  for (let i = 0; i < 44; i++) vents.push({ at: [mx - 1.5 + i * 0.07, Y1 + 0.026, mz], size: [0.03, 0.002, D * 0.72] });
  copies(roof, unitBox, mats.epoxy, vents);
  // Back panel with its expansion slots
  box(rear, mats.shell, [X0, 0.25, mz], [0.03, 2.9, D]);
  box(rear, mats.shell, [X0, 3.3, mz], [0.03, 0.4, D]);
  for (let i = 0; i < 7; i++) box(rear, mats.steel, [X0 + 0.02, 1.16 - i * 0.203, 0.7], [0.015, 0.17, 1.2]);
  // Front: a frame with a fine mesh, three fans behind it
  for (const s of [Z0 + 0.06, Z1 - 0.05]) box(front, mats.shell, [X1, my, s], [0.14, H + 0.05, 0.12], 0.03);
  for (const s of [Y0 + 0.03, Y1 - 0.03]) box(front, mats.shell, [X1, s, mz], [0.14, 0.12, D], 0.03);
  const slats: Spot[] = [];
  for (let i = 0; i < 60; i++) slats.push({ at: [X1 + 0.02, my, Z0 + 0.14 + i * ((D - 0.28) / 59)], size: [0.05, H - 0.1, 0.014] });
  copies(front, unitBox, mats.mesh, slats);
  const intake = panel('fans'), exhaust = panel('exhaust');
  const fans = [0.32, 1.56, 2.8].map((y) => fan(intake, [X1 - 0.24, y, 0.84], 1.2, [0, Math.PI / 2, 0]));
  fans.push(fan(exhaust, [X0 + 0.15, 2.18, 0.98], 1.2, [0, Math.PI / 2, 0]));
  // Power supply under its cover
  box(floor, mats.shroud, [mx, -0.36, mz + 0.1], [W - 0.12, 0.03, D - 0.3], 0.01);
  box(floor, mats.shroud, [mx + 0.62, -0.79, Z1 - 0.13], [W - 1.42, 0.84, 0.03], 0.01);
  const supply = put(panel('power-supply'), new THREE.Group(), [0.62, -0.79, 0.95]);
  box(supply, mats.shellDark, [0, 0, 0], [1.4, 0.8, 1.5], 0.02);
  for (let i = 0; i < 9; i++) box(supply, mats.mesh, [-0.5 + i * 0.12, 0, 0.752], [0.05, 0.62, 0.004]);
  for (const x of [X0 + 0.35, X1 - 0.35]) for (const z of [Z0 + 0.3, Z1 - 0.3]) box(shell, mats.plastic, [x, Y0 - 0.06, z], [0.4, 0.09, 0.2], 0.03);
  for (const z of [Z1 - 0.03]) for (const y of [Y0 + 0.03, Y1 - 0.03]) box(shell, mats.shell, [mx, y, z], [W, 0.09, 0.07], 0.02);
  box(shell, mats.shell, [X0 + 0.03, my, Z1 - 0.03], [0.09, H, 0.07], 0.02);
  // A plain light strip along the roof, so the inside can be seen at night
  const wires = panel('cables');
  cables(wires);
  for (const p of [shell, ...loose]) bake(p);
  const strip = box(roof, lightStrip, [mx + 0.1, Y1 - 0.045, Z1 - 0.16], [3.4, 0.02, 0.03]);
  strip.castShadow = false;
  const lamps: [THREE.PointLight, number][] = [];
  [[0.7, 3.2, 2.2, 1.5], [3.0, 2.6, 1.9, 1.1], [1.5, -0.1, 1.7, 0.7]].forEach(([x, y, z, k], i) => {
    const l = put(group, new THREE.PointLight(i === 1 ? '#ffc48a' : '#c4d6ff', 1, 9, 1.5), [x, y, z]);
    lamps.push([l, k]);
  });
  /** The lights inside the case, from 0 without power to 1. */
  let bright = 1;
  const light = (power = bright) => {
    bright = power;
    const { t } = theme;
    lightStrip.color.setRGB(mix(3.2, 0.9, t), mix(3.6, 0.85, t), mix(4.4, 0.7, t)).multiplyScalar(mix(0.02, 1, power));
    for (const [l, k] of lamps) l.intensity = k * mix(8, 0.35, t) * mix(0.12, 1, power);
  };
  onTheme(() => light());

  // --- The glass side, hinged at the back edge
  const door = put(group, new THREE.Group(), [X0 + 0.02, my, Z1 + 0.02]);
  const glass = mats.glass.clone(), pane = box(door, glass, [W / 2, 0, 0], [W, H - 0.02, 0.035], 0.012);
  pane.renderOrder = 5;
  onTheme(() => {
    glass.color.copy(mats.glass.color);
    glass.roughness = mats.glass.roughness;
  });
  const reach = new THREE.Box3(new THREE.Vector3(0, -H / 2, 0), new THREE.Vector3(W, H / 2, 0));
  /** Some flights pass through the pane while it swings. It clears as the camera gets close, or the whole picture would flicker. */
  const clearPane = (camera: THREE.Vector3, show: number) => {
    glass.opacity = mats.glass.opacity * show * ramp(reach.distanceToPoint(door.worldToLocal(camera.clone())), 0.5, 4);
    door.visible = show > 0;
  };
  for (const s of [-1, 1]) box(door, mats.shell, [W - 0.09, s * 0.7, 0.02], [0.05, 0.3, 0.05], 0.015);

  // --- Paths that data takes. They light up when something travels along them.
  const path = (points: V3[]): THREE.Mesh => {
    const t = tube(group, signal(dataColor, 0.7, true), points, 0.008, 6);
    t.castShadow = t.receiveShadow = false;
    return t;
  };
  const paths = {
    usb: path([[-0.1, 2.6, 0.17], [0.2, 2.6, 0.1], [0.36, 2.3, 0.02], [0.4, 1.35, 0.012], [0.47, 1.02, 0.012], [1.25, 1.0, 0.012], [1.62, 0.74, 0.012], [1.72, 0.62, 0.02]]),
    interrupt: path([[1.8, 0.8, 0.02], [1.56, 1.02, 0.012], [1.55, 1.3, 0.012], [1.24, 1.66, 0.012], [1.2, 1.92, 0.012], [1.12, 2.0, 0.04]]),
  };

  // Where each named part is, so that names stay off the others. Measured before anything has moved.
  const around = (...list: THREE.Object3D[]) => list.reduce((b, o) => b.expandByObject(o), new THREE.Box3());
  const block = (...v: [number, number, number, number, number, number]) => new THREE.Box3(new THREE.Vector3(v[0], v[1], v[2]), new THREE.Vector3(v[3], v[4], v[5]));
  const outlines = {
    cooler: [around(cool)], memory: [around(...sticks.map((s) => s.group))], graphics: [around(card)], drive: [block(0.3, 0.15, 0, 1.14, 0.38, 0.05)],
    chipset: [block(1.69, 0.31, 0, 2.21, 0.83, 0.1)], power: [block(-0.08, -1.19, 0.2, 1.32, -0.39, 1.7)], fans: [around(...fans.slice(0, 3)), around(fans[3])],
  };

  // Parts without a name that look like something a name could belong to: two drive covers, the battery and the card slots at the back.
  const others = [block(2.91, 1.12, -0.06, 3.53, 1.98, 0.03), block(2.91, 0.07, -0.06, 3.53, 0.93, 0.03), block(1.18, 0.13, 0, 1.42, 0.37, 0.06), block(-0.2, -0.1, 0.1, -0.16, 1.25, 1.3)];

  return { group, inside, light, pieces, outlines, others, cooler: cool, sticks, card, door, clearPane, paths, fans: [...fans, ...(cool.userData.fans as THREE.Object3D[]), ...(card.userData.fans as THREE.Object3D[])] };
}
