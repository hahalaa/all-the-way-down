/** The processor: a metal lid over a chip that sits face down. Lift it, turn it over, and one core rises like a small city. */
import * as THREE from 'three';
import { dataColor, glow, mats, mix, onTheme, uniformPair } from './look';
import { box, canvas, clamp, corners, copies, MONO, put, ramp, seeded, SANS, sheet, unitBox, type Spot, type V3 } from './kit';
import { Card, CARD_INK, Tiles } from './paper';
import type { Journey } from '../model/app';

/** The chip is 16 x 12 mm. Units are 10 cm. */
const DIE = { w: 0.16, h: 0.12 };
const CORE = { x: -0.0245, y: 0.0375, w: 0.0296, h: 0.0405 };

/** One core's main areas, as fractions of the core. Real cores mix these together more than any map can show. */
export const BLOCKS = [
  { name: 'Fetch', x: 0.02, y: 0.68, w: 0.4, h: 0.17, tall: 0.5 },
  { name: 'Decode', x: 0.45, y: 0.68, w: 0.53, h: 0.3, tall: 0.75 },
  { name: 'Registers', x: 0.02, y: 0.37, w: 0.4, h: 0.28, tall: 1.05 },
  { name: 'Arithmetic unit', x: 0.45, y: 0.37, w: 0.53, h: 0.28, tall: 1.35 },
  { name: 'Cache', x: 0.02, y: 0.02, w: 0.96, h: 0.32, tall: 0.4 },
  { name: 'Branch predictor', x: 0.02, y: 0.86, w: 0.4, h: 0.12, tall: 0.62 },
];

/** Finer and finer wiring, so the surface always has another level of detail waiting as the camera falls towards it. */
const CIRCUIT = `
float ch(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wires(vec2 q, float id, float regular){
  vec2 c = floor(q), f = fract(q);
  float h = mix(ch(c + id * 7.7), .3, regular), k = mix(ch(c * 1.3 + id), .2, regular);
  float n = 3. + floor(h * 5.);
  vec2 g = k > .5 ? f : f.yx;
  float line = abs(fract(g.x * n) - .5);
  float cut = step(.12, abs(fract(g.y * (1. + floor(k * 3.)) + ch(vec2(floor(g.x * n), id) + c)) - .5) * 2.);
  float edge = step(.03, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)));
  return smoothstep(.3, .2, line) * max(cut, regular) * edge * mix(.55 + .45 * ch(c + 3.1), 1., regular);
}
/* p is measured from the place the camera is heading for, so it stays exact at any depth. */
float circuit(vec2 p, float regular){
  float px = max(length(dFdx(p)), length(dFdy(p)));
  float level = log(px * 22.) / log(5.), base = floor(level), t = fract(level), sum = 0.;
  for (int i = 0; i < 4; i++) {
    float e = base + float(i) , s = pow(5., e);
    float w = i == 0 ? 1. - t : i == 3 ? t : 1.;
    sum += wires(p / s + .5, e, regular) * w * (i == 0 ? .6 : i == 1 ? .85 : .7);
  }
  return sum / 2.2;
}`;

/** Square rings that shrink towards the centre: small triangles near the target keep positions exact during the dive. */
export function ringPlane(w: number, h: number, cx: number, cy: number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const corners: [number, number][] = [[-w / 2 - cx, -h / 2 - cy], [w / 2 - cx, -h / 2 - cy], [w / 2 - cx, h / 2 - cy], [-w / 2 - cx, h / 2 - cy]];
  const rings = 14;
  for (let r = 0; r <= rings; r++) for (const [x, y] of corners) {
    const k = r === rings ? 0 : 0.22 ** r;
    pos.push(x * k, y * k, 0);
    uv.push((x * k + cx) / w + 0.5, (y * k + cy) / h + 0.5);
  }
  for (let r = 0; r < rings; r++) for (let i = 0; i < 4; i++) {
    const a = r * 4 + i, b = r * 4 + ((i + 1) % 4);
    idx.push(a, b, a + 4, b, b + 4, a + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Bare chip surface: colours that shift with the angle like oil on water, over wiring that never runs out. */
export function dieMaterial(map: THREE.Texture, regular: number, from: number): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({ map, metalness: 0.75, roughness: 0.3, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessMinimum: 260, iridescenceThicknessMaximum: 260, polygonOffset: true, polygonOffsetFactor: -1 });
  const u = { uBase: uniformPair('#34496e', '#d6c6ac'), uCopper: uniformPair('#e0995c', '#ecb06a'), uDeep: uniformPair('#0d1420', '#8b6f55'), uFrom: { value: from }, uLight: { value: 0 }, uDim: { value: 0 }, uPlain: { value: 0 } };
  onTheme((t) => {
    u.uLight.value = mix(0.16, 0.03, t);
    u.uPlain.value = t;
    u.uDim.value = mix(3.2, regular ? 0.8 : 1.6, t);
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vRel;\nvoid main() { vRel = position.xy;');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying vec2 vRel; uniform vec3 uBase, uCopper, uDeep; uniform float uFrom, uLight, uDim, uPlain; float metalLine, plain; ${CIRCUIT}\nvoid main() {`)
      .replace('#include <map_fragment>', `vec3 plan = texture2D(map, vMapUv).rgb;
        float size = max(length(dFdx(vRel)), length(dFdy(vRel)));
        float deep = smoothstep(uFrom, uFrom * .12, size);
        // By day the rainbow gives way to copper wiring on the way down, or it would drown the lines in red.
        plain = uPlain * smoothstep(uFrom * 6., uFrom * 1.5, size);
        metalLine = mix(plan.r * .75, circuit(vRel, ${regular.toFixed(1)}), max(max(deep, plain), .28));
        diffuseColor.rgb = mix(mix(uBase, uDeep, max(plan.b * (1. - deep), deep * .75)) * (1. - .55 * plain), uCopper, clamp(metalLine, 0., 1.) * mix(.5, .95, deep));
        // Layers this thin split light into colours that slide as you move, like oil on water.
        vec3 eye = normalize(vViewPosition);
        vec3 film = .5 + .5 * cos(6.2832 * (eye.x * 1.5 + eye.y * 1.1 + plan.b * .22 + vRel.x * 5. + vec3(0., .33, .62)));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (.35 + 1.5 * film), .62 * (1. - max(deep, plain)));`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(roughness, .62, deep);
        ${regular ? 'roughnessFactor = mix(roughnessFactor, .8, smoothstep(8e-4, 1.2e-4, size));' : ''}`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.iridescence *= 1. - plain;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += uCopper * metalLine * (uLight + plain * .12);')
      .replace('#include <opaque_fragment>', `// Close up, a bright reflection would burn out to white. Dim it but keep its colour.
        outgoingLight /= 1. + max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) * uDim * smoothstep(${regular ? '8e-4, 1.2e-4' : '4e-5, 8e-6'}, size);
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `die${regular}/${from}`;
  return m;
}

function floorplan(): THREE.Texture {
  const S = 2048 / DIE.w;
  return canvas(2048, 1536, (c) => {
    const rand = seeded(77);
    c.setTransform(S, 0, 0, -S, 1024, 768);
    const area = (x: number, y: number, w: number, h: number, kind: 'store' | 'logic') => {
      c.fillStyle = `rgba(0,0,255,${0.25 + rand() * 0.4})`;
      c.fillRect(x, y, w, h);
      if (kind === 'store') {
        // Storage is a neat grid of identical cells.
        const nx = Math.max(2, Math.round(w / 0.0017)), ny = Math.max(2, Math.round(h / 0.0024));
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
          c.fillStyle = `rgba(255,0,0,${0.32 + rand() * 0.16})`;
          c.fillRect(x + ((i + 0.08) * w) / nx, y + ((j + 0.08) * h) / ny, (w / nx) * 0.84, (h / ny) * 0.84);
        }
      } else {
        // Logic looks like fine grain, in uneven patches.
        for (let i = 0; i < (w * h) / 2.2e-7; i++) {
          c.fillStyle = `rgba(255,0,0,${rand() * 0.36})`;
          c.fillRect(x + rand() * w * 0.97, y + rand() * h * 0.98, 0.0003 + rand() * 0.0011, 0.00012);
        }
      }
    };
    for (let i = 0; i < 4; i++) for (const s of [1, -1]) {
      const x0 = CORE.x + (i - 1) * 0.0308 - CORE.w / 2, y0 = s * CORE.y - CORE.h / 2;
      for (const b of BLOCKS) {
        const y = s > 0 ? b.y : 1 - b.y - b.h;
        area(x0 + b.x * CORE.w, y0 + y * CORE.h, b.w * CORE.w, b.h * CORE.h, b.name === 'Cache' || b.name === 'Registers' ? 'store' : 'logic');
      }
    }
    for (let i = 0; i < 4; i++) area(CORE.x + (i - 1) * 0.0308 - CORE.w / 2, -0.0155, CORE.w, 0.031, 'store');
    area(-0.078, -0.057, 0.0068, 0.114, 'logic');
    area(0.054, -0.057, 0.0235, 0.05, 'logic');
    area(0.054, -0.003, 0.0235, 0.03, 'store');
    area(0.054, 0.031, 0.0235, 0.027, 'logic');
    c.strokeStyle = 'rgba(0,0,255,1)';
    c.lineWidth = 0.0004;
    c.strokeRect(-0.0793, -0.0593, 0.1586, 0.1186);
  });
}

/** `z` is out of the board. The group sits on the socket. */
export function buildProcessor(parent: THREE.Object3D, at: V3) {
  const g = put(parent, new THREE.Group(), [at[0], at[1], 0.03]);
  box(g, mats.substrate, [0, 0, 0.006], [0.4, 0.4, 0.012], 0.002);
  const bits: Spot[] = [];
  // A row of capacitors along each side of the chip.
  for (let i = -8; i <= 8; i++) for (const s of [-1, 1]) {
    bits.push({ at: [s * 0.128, i * 0.0125, 0.014], size: [0.004, 0.008, 0.004] }, { at: [i * 0.0125, s * 0.128, 0.014], size: [0.008, 0.004, 0.004] });
  }
  copies(g, unitBox, mats.ceramicPart, bits);
  const bumps: Spot[] = [];
  for (let i = 0; i < 44; i++) for (let j = 0; j < 33; j++) bumps.push({ at: [(i - 21.5) * 0.0035, (j - 16) * 0.0035, 0.0121], size: [0.0021, 0.0021, 0.0004] });
  copies(g, unitBox, mats.copper, bumps);

  // The lid, with the kind of engraving every processor carries.
  const lid = put(g, new THREE.Group());
  box(lid, mats.lid, [0, 0, 0.026], [0.36, 0.36, 0.012], 0.006);
  box(lid, mats.lid, [0, 0, 0.039], [0.3, 0.3, 0.016], 0.007);
  const etched = new THREE.MeshPhysicalMaterial({ transparent: true, metalness: 0.6, roughness: 0.7, alphaMap: canvas(1024, 1024, (c) => {
    c.fillStyle = '#0f0';
    c.textAlign = 'center';
    c.font = `500 70px ${SANS}`;
    c.fillText('PROCESSOR', 512, 330);
    c.font = `400 42px ${MONO}`;
    ['8 CORES  64-BIT', 'ASSEMBLED FOR', 'ALL THE WAY DOWN'].forEach((l, i) => c.fillText(l, 512, 480 + i * 74));
    c.beginPath();
    c.moveTo(60, 960); c.lineTo(60, 890); c.lineTo(130, 960);
    c.fill();
  }) });
  onTheme((t) => etched.color.setRGB(mix(0.06, 0.16, t), mix(0.07, 0.13, t), mix(0.09, 0.1, t)));
  sheet(lid, etched, [0, 0, 0.0474], 0.27, 0.27).castShadow = false;

  // The chip itself. Its patterned side faces the board until it is turned over.
  const die = put(g, new THREE.Group(), [0, 0, 0.0165]);
  box(die, mats.silicon, [0, 0, 0], [DIE.w, DIE.h, 0.007]);
  const face = put(die, new THREE.Group(), [0, 0, -0.0036], [0, Math.PI, 0]);
  const alu = BLOCKS[3];
  const target: V3 = [CORE.x + (alu.x + alu.w * 0.5 - 0.5) * CORE.w, CORE.y + (alu.y + alu.h * 0.5 - 0.5) * CORE.h, 0];
  const plan = floorplan();
  const surface = put(face, new THREE.Mesh(ringPlane(DIE.w, DIE.h, target[0], target[1]), dieMaterial(plan, 0, 4e-6)), target);
  surface.receiveShadow = true;

  // The chosen core rises out of the surface, block by block.
  const city = put(face, new THREE.Group(), [CORE.x - CORE.w / 2, CORE.y - CORE.h / 2, 0]);
  const HIGH = 0.0042;
  const blocks = BLOCKS.map((b, i) => {
    const o = put(city, new THREE.Group(), [(b.x + b.w / 2) * CORE.w, (b.y + b.h / 2) * CORE.h, 0]);
    const side = new THREE.MeshPhysicalMaterial({ metalness: 0.5, roughness: 0.4, transparent: true });
    const lit = { value: 0 };
    const base = uniformPair('#2a3a52', '#b89c78');
    onTheme(() => side.color.copy(base.value));
    side.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uLit: lit, uData: dataColor, uGlow: glow });
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vO, vNo;\nvoid main() { vO = position; vNo = normal;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float uLit, uGlow; uniform vec3 uData; varying vec3 vO, vNo; ${CIRCUIT}\nvoid main() {`)
        .replace('#include <emissivemap_fragment>', `float line = circuit((abs(vNo.z) > .5 ? vO.xy : abs(vNo.x) > .5 ? vO.yz : vO.xz) * 1. + 3.1, ${b.name === 'Cache' || b.name === 'Registers' ? '1.' : '0.'});
          diffuseColor.rgb *= .45 + line * 1.1; totalEmissiveRadiance += uData * line * uLit * uGlow * .42;`);
    };
    side.customProgramCacheKey = () => `block${b.name === 'Cache' || b.name === 'Registers'}`;
    const m = box(o, side, [0, 0, 0], [b.w * CORE.w * 0.96, b.h * CORE.h * 0.95, HIGH], 0.0002);
    return { o, m, side, lit, tall: b.tall, i };
  });

  // The visitor's letter as eight tiles, floating above the arithmetic unit, and the instruction beside it.
  const T = 0.0033;
  const tiles = new Tiles(face, 9, T, T * 1.18);
  let card: Card | undefined, wide: boolean | undefined, stand = 1;
  let journey: Journey | undefined;

  const drawCard = (j: Journey, landscape: boolean) => {
    card?.remove();
    const w = landscape ? 0.036 : 0.044, h = landscape ? 0.03 : 0.0175;
    const bits = j.instruction.word.toString(2).padStart(32, '0'), doing = j.changes ? 'take 32 away from your letter' : 'jump if your key is below 97';
    // Drawn in millimetres.
    card = new Card(face, w, h, 26000, (c) => {
      const line = (t: string, x: number, y: number, size: number, ink: string, font = MONO) => {
        c.fillStyle = ink;
        c.font = `${font === MONO ? 700 : 500} ${size}px ${font}`;
        c.fillText(t, x, y);
        // A little heavier than the font, or the thin strokes blur into the paper.
        c.strokeStyle = ink;
        c.lineWidth = size * 0.06;
        c.strokeText(t, x, y);
      };
      if (landscape) {
        line('This instruction', 0.2, 0.4, 0.2, '#00f', SANS);
        line(j.instruction.text, 0.2, 0.71, 0.29, '#0f0');
        line('tells the core to', 0.2, 1.14, 0.2, '#00f', SANS);
        line(doing, 0.2, 1.43, 0.25, '#0f0', SANS);
        line('and is these 32 bits', 0.2, 1.91, 0.2, '#00f', SANS);
        line(bits.slice(0, 16), 0.2, 2.22, 0.29, '#0f0');
        line(bits.slice(16), 0.2, 2.56, 0.29, '#0f0');
      } else {
        line(j.instruction.text, 0.2, 0.42, 0.33, '#0f0');
        line(doing, 0.2, 0.83, 0.28, '#0f0', SANS);
        line(bits.slice(0, 16), 0.2, 1.2, 0.31, '#0f0');
        line(bits.slice(16), 0.2, 1.54, 0.31, '#0f0');
      }
      // The lamp that lights the chip shines on this card as well, so the ink is darker or the words would glow.
    }, 0.01, { ...CARD_INK, g: ['#76818f', CARD_INK.g[1]], b: ['#626d7c', CARD_INK.b[1]] });
    wide = landscape;
  };

  return {
    group: g, face, target,
    prepare(j: Journey) {
      journey = j;
      wide = undefined;
    },
    /** `lid`, `turn` and `rise` run from 0 to 1. `t` is seconds since arriving at this stop. `told` is whether the story is here, or only a part is on show. */
    pose(c: { lid: number; turn: number; rise: number }, t: number, landscape: boolean, close: number, told = true) {
      const l = c.lid;
      lid.position.set(-0.36 * ramp(l, 0.25, 1), 0.02 * l, 0.26 * ramp(l, 0, 0.7));
      lid.rotation.set(0.2 * l, -0.5 * ramp(l, 0.3, 1), 0.12 * l);
      const up = Math.sin(clamp(c.turn) * Math.PI) * 0.05;
      die.position.z = 0.0165 + 0.03 * ramp(c.turn, 0, 0.5) + up;
      die.rotation.set(0, Math.PI * ramp(c.turn, 0.1, 0.95), 0);

      // Fetch, decode, read the register, add, write back: the lit block says which step this is.
      const step = t < 1.2 ? -1 : t < 2.6 ? 0 : t < 4 ? 1 : t < 5.2 ? 2 : t < 7 ? 3 : t < 8.4 ? 2 : -1;
      const rise = c.rise * (1 - close);
      for (const b of blocks) {
        const k = ramp(rise, b.i * 0.1, 0.55 + b.i * 0.1);
        b.o.visible = k > 0.001;
        // Flat, a block would replace the pattern under it in one frame.
        b.side.opacity = ramp(k, 0, 0.6);
        b.m.scale.z = Math.max(0.001, k * b.tall);
        b.m.position.z = (HIGH * b.tall * k) / 2;
        b.lit.value += ((b.i === step ? 1.5 : 0.22) - b.lit.value) * 0.12;
      }
      const show = ramp(rise, 0.6, 1);
      tiles.mesh.visible = show > 0;
      if (journey && wide !== landscape) drawCard(journey, landscape);
      if (card) {
        stand += ((told ? 1 : 0) - stand) * 0.12;
        card.group.visible = show * stand > 0.01;
        card.group.scale.setScalar(Math.max(0.001, show * stand));
        // The card stands up from the chip like a museum label.
        if (landscape) card.group.position.set(CORE.x + CORE.w / 2 + 0.0225, CORE.y - 0.003, 0.0125);
        else card.group.position.set(CORE.x, CORE.y - CORE.h / 2 - 0.018, 0.0085);
        card.group.rotation.set(-0.5, 0.14, 0);
      }
      if (!journey || !show) return;
      const flip = ramp(t, 5.6, 6.6);
      const y = CORE.y - CORE.h / 2 - 0.0042;
      for (let i = 0; i < 8; i++) {
        const before = (journey.before >> (7 - i)) & 1, after = (journey.after >> (7 - i)) & 1;
        const changed = before !== after;
        tiles.set(i, {
          at: [CORE.x + (i - 3.5) * T * 1.1, y, 0.0034 + (changed ? Math.sin(flip * Math.PI) * 0.004 : 0)], tilt: -0.5, glyph: 48 + before, back: 48 + after,
          flip: changed ? flip : 0, size: show, lit: changed ? 1 : 0, letter: 1,
        });
      }
      // The letter waits in a register, visits the arithmetic unit, and goes back.
      const over = (i: number) => (BLOCKS[i].x + BLOCKS[i].w / 2 - 0.5) * CORE.w;
      const away = ramp(t, 4.4, 5.3) - ramp(t, 7, 7.9);
      tiles.set(8, {
        at: [CORE.x + mix(over(2), over(3), away), CORE.y + 0.0005, 0.0085 + 0.0022 * Math.sin(away * Math.PI)], tilt: -0.5,
        glyph: flip > 0.5 ? journey.after : journey.before, size: show * 1.35, lit: 1, letter: 1,
      });
      tiles.done();
    },
    /** The block with this name, as corners. */
    outline(name: string): THREE.Vector3[] {
      const b = BLOCKS.find((x) => x.name === name)!;
      return corners(new THREE.Box3(new THREE.Vector3(b.x * CORE.w, b.y * CORE.h, 0), new THREE.Vector3((b.x + b.w) * CORE.w, (b.y + b.h) * CORE.h, HIGH * b.tall)), city);
    },
    /** The code card and the letter's bits, which no name may cover. The big tile moves, so its whole path counts. */
    words(): THREE.Vector3[][] {
      const at = (x0: number, y0: number, x1: number, y1: number, z: number) => corners(new THREE.Box3(new THREE.Vector3(x0, y0, z), new THREE.Vector3(x1, y1, z)), face);
      const y = CORE.y - CORE.h / 2 - 0.0042, big = T * 0.8, over = (i: number) => CORE.x + (BLOCKS[i].x + BLOCKS[i].w / 2 - 0.5) * CORE.w;
      return [
        ...(card ? [corners(new THREE.Box3(new THREE.Vector3(-card.w / 2, -card.h / 2, 0), new THREE.Vector3(card.w / 2, card.h / 2, 0)), card.group)] : []),
        at(CORE.x - T * 4.5, y - T * 0.7, CORE.x + T * 4.5, y + T * 0.7, 0.0034), at(over(2) - big, CORE.y - big, over(3) + big, CORE.y + big, 0.0085),
      ];
    },
    blockAt(name: string): THREE.Vector3 {
      const b = BLOCKS.find((x) => x.name === name)!;
      return city.localToWorld(new THREE.Vector3((b.x + b.w * (name === 'Fetch' || name === 'Registers' ? 0.08 : 0.92)) * CORE.w, (b.y + b.h * (name === 'Cache' ? 0.3 : 0.6)) * CORE.h, HIGH * b.tall));
    },
  };
}
