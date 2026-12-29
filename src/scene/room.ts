/** The desk by the window, with everything on it except the computer. Units are 10 cm; the desk top is y = 0. */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { letterColor, LETTER, mats, mix, onTheme, printed, theme, uniformPair } from './look';
import { bake, box, breathe, canvas, copies, GREEN, mesh, put, RED, rod, SANS, seeded, SERIF, sheet, tube, type V3 } from './kit';
import { NOTE } from '../model/app';
import { KEYS } from '../model/system';

/** A 27-inch panel with 2560 x 1440 pixels. */
export const SCREEN = { w: 5.97, h: 3.36, px: 2560, py: 1440, at: new THREE.Vector3(-1.35, 2.72, -1.55) };
const KEY = 0.1905;
const BOARD_AT: V3 = [-1.35, 0, 1.75];

const woodGrain = (seed: number) => canvas(2048, 1024, (c) => {
  const rand = seeded(seed);
  for (let i = 0; i < 900; i++) {
    const y = rand() * 1024, a = rand() * 0.16;
    c.strokeStyle = `rgba(255,0,0,${a})`;
    c.lineWidth = 0.6 + rand() * 3.4;
    c.beginPath();
    c.moveTo(0, y);
    const w = 6 + rand() * 22, p = rand() * 6;
    for (let x = 0; x <= 2048; x += 64) c.lineTo(x, y + Math.sin(x / 420 + p) * w + Math.sin(x / 130 + p * 3) * 3);
    c.stroke();
  }
  // Boards laid side by side
  c.strokeStyle = 'rgba(0,0,255,.9)';
  c.lineWidth = 2.5;
  for (const y of [255, 511, 767]) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(2048, y);
    c.stroke();
  }
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = `rgba(0,0,255,${rand() * 0.28})`;
    c.fillRect(rand() * 2048, rand() * 1024, 8 + rand() * 34, 1);
  }
}, true);

const NOISE = `
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }`;

function outside(clock: { value: number }): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    uniforms: { uDay: { value: 0 }, uSpring: { value: 0 }, uTime: clock },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uDay, uSpring, uTime; ${NOISE}
      float roof(float col, float d){ return .85 - d * .17 - .32 * hash(vec2(col, d)); }
      /* Everything out there is far out of focus: soft roof lines, and each light a round disc. */
      vec3 city(vec2 p){
        vec3 c = mix(vec3(.05,.045,.06), vec3(.008,.014,.034), smoothstep(-.1, .75, p.y));
        for (int l = 0; l < 3; l++) {
          float d = float(l), s = 3.2 + d * 1.9;
          vec2 q = p * s + d * 17.3;
          float col = floor(q.x), fx = q.x - col;
          float top = mix(mix(roof(col - 1., d), roof(col, d), smoothstep(-.09, .09, fx)), roof(col + 1., d), smoothstep(.91, 1.09, fx));
          float wall = smoothstep(.03, -.03, p.y - top);
          c = mix(c, mix(vec3(.012,.016,.028), vec3(.022,.026,.04), d / 2.), wall * .8);
          float n = 12. + d * 6.;
          vec2 g = p * vec2(1.446, 1.) * n + d * 3.7, id = floor(g), f = fract(g) - .5 - (vec2(hash(id + 1.3), hash(id + 6.1)) - .5) * .2;
          vec2 mid = (id + .5 - d * 3.7) / n / vec2(1.446, 1.);
          float on = step(.66, hash(id + d * 31.)) * step(mid.y, roof(floor(mid.x * s + d * 17.3), d) - .05);
          float disc = smoothstep(.38, .31, length(f)), ring = .75 + .4 * smoothstep(.15, .36, length(f));
          vec3 hue = mix(vec3(1., .56, .22), vec3(.6, .76, 1.), step(.76, hash(id * 1.7 + 3.)));
          c += hue * disc * ring * on * (.1 + .4 * hash(id + 9.)) * (1. - d * .2);
        }
        // Traffic at street level
        for (int i = 0; i < 7; i++) {
          float k = float(i);
          vec2 q = vec2(fract(k * .618 + uTime * (.006 + .004 * hash(vec2(k, 1.)))) * 1.3 - .15, .05 + .05 * hash(vec2(k, 2.)));
          float disc = smoothstep(.03, .022, length((p - q) * vec2(1.35, 1.)));
          c += mix(vec3(1., .75, .45), vec3(1., .1, .06), mod(k, 2.)) * disc * .55;
        }
        return c;
      }
      vec3 garden(vec2 p){
        vec3 sky = mix(mix(vec3(1.25, .86, .48), vec3(.95, .82, .62), p.y), mix(vec3(1.1, 1.02, .82), vec3(.66, .84, 1.04), p.y), uSpring);
        vec3 c = sky * 1.5;
        for (int l = 0; l < 4; l++) {
          float d = float(l);
          vec2 q = p * (2.2 + d * .9) + vec2(d * 5.2 + sin(uTime * .1 + d) * .02, d * 2.7);
          float body = fbm(q * 1.5) + .34 * (1. - p.y) + .05 * d;
          vec3 leaf = mix(vec3(.86,.36,.07), vec3(1.05,.64,.14), noise(q * 2.6));
          leaf = mix(leaf, vec3(.5,.42,.12), step(.6, noise(q * .8 + 4.)) * .7);
          // In spring the nearer trees are in blossom and the rest are in new leaf.
          vec3 young = mix(vec3(.36,.62,.14), vec3(.66,.88,.3), noise(q * 2.6));
          young = mix(young, mix(vec3(1.75,.82,1.02), vec3(1.8,1.32,1.35), noise(q * 5.)), smoothstep(.46, .56, noise(q * 1.3 + 9. + d * 3.)) * (.55 + .13 * d));
          leaf = mix(leaf, young, uSpring);
          leaf *= .42 + .75 * noise(q * 4.3 + 9.);
          c = mix(c, leaf * (1.15 - d * .16), smoothstep(.5, .6, body));
          // Sunlight through the gaps, as round out-of-focus spots
          vec2 g = q * 4.6, id = floor(g), f = fract(g) - .5;
          float r = .22 + .22 * hash(id + 2.);
          c += mix(vec3(1., .74, .36), vec3(1., .95, .74), uSpring) * smoothstep(r, r - .06, length(f)) * step(.8, hash(id + d)) * .42;
        }
        float trunk = smoothstep(.028, .02, abs(p.x - .22 - .02 * sin(p.y * 5.))) + smoothstep(.018, .012, abs(p.x - .78 + .03 * p.y));
        c = mix(c, vec3(.17,.09,.045), clamp(trunk, 0., 1.) * .85);
        // Leaves drifting down, or petals
        for (int i = 0; i < 9; i++) {
          float k = float(i), t = fract(k * .37 + uTime * (.03 + .015 * hash(vec2(k, 5.))));
          vec2 q = vec2(hash(vec2(k, 3.)) + .06 * sin(t * 9. + k), 1.08 - t * 1.2);
          vec2 e = (p - q) * vec2(1.35, 1.); float a = t * 7. + k; e = mat2(cos(a), -sin(a), sin(a), cos(a)) * e;
          c = mix(c, mix(vec3(.95,.42,.08), vec3(1.25,.86,.92), uSpring), smoothstep(.016, .01, length(e * vec2(1., 1.9)) * (1. + .5 * uSpring)));
        }
        return c;
      }
      void main(){
        vec2 p = vUv; vec3 night = vec3(0.), day = vec3(0.);
        if (uDay < 1.) {
          // Raindrops bend the city behind them
          vec2 g = p * vec2(26., 19.); g.y += uTime * .1 * step(.86, hash(vec2(floor(g.x), 4.))) * 6.;
          vec2 id = floor(g), f = fract(g) - .5 - (vec2(hash(id), hash(id + 5.)) - .5) * .5;
          float r = .1 + .16 * hash(id + 8.), drop = smoothstep(r, r * .55, length(f * vec2(1., .8))) * step(.45, hash(id + 2.));
          night = city(p + f * drop * .07) * (1. + drop * .35) + vec3(.012, .017, .026) * drop;
        }
        if (uDay > 0.) day = garden(p);
        gl_FragColor = vec4(mix(night * 1.5, day * 1.25, smoothstep(0., 1., uDay)), 1.);
      }`,
  });
  onTheme((t) => {
    m.uniforms.uDay.value = t;
    m.uniforms.uSpring.value = theme.spring;
  });
  return m;
}

/** What the notes app draws. Returns where the letter starts. Channels: red is the visitor's letter, green is text, blue is the app's frame. */
export function drawNotes(c: CanvasRenderingContext2D, letter: string, cursor: boolean, night: boolean): number {
  const { px, py } = SCREEN;
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#000';
  c.fillRect(0, 0, px, py);
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = 'rgba(0,0,255,.34)';
  c.fillRect(0, 0, px, 84);
  c.fillStyle = `rgba(0,255,0,${night ? 0.62 : 0.95})`;
  c.font = `500 40px ${SANS}`;
  c.textAlign = 'left';
  c.fillText('Notes', 64, 57);
  c.textAlign = 'right';
  c.fillText(night ? '22:41' : '16:41', px - 64, 57);
  c.textAlign = 'left';
  c.fillStyle = GREEN;
  c.font = `500 212px ${SERIF}`;
  const lines = [NOTE.slice(0, 8), NOTE.slice(8)];
  lines.forEach((l, i) => c.fillText(l, 300, 420 + i * 250));
  const end = 300 + c.measureText(lines[1]).width + 6;
  c.fillStyle = RED;
  if (letter) c.fillText(letter, end, 670);
  if (cursor) c.fillRect(end + 14 + (letter ? c.measureText(letter).width : 0), 510, 12, 180);
  return Math.floor(end);
}

function screenMaterial(tex: THREE.Texture): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: tex }, uRes: { value: new THREE.Vector2(SCREEN.px, SCREEN.py) }, uPower: { value: 1 }, uInk: { value: 1 },
      uBase: uniformPair('#0a0f18', '#f0e0bf'), uText: uniformPair('#d5dfec', '#3a261a'),
      uLetter: uniformPair(LETTER.night, LETTER.day), uBar: uniformPair('#26344a', '#c9a878'),
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D map; uniform vec2 uRes; uniform float uPower, uInk; uniform vec3 uBase, uText, uLetter, uBar;
      vec3 ink(vec3 k){ return mix(mix(mix(uBase, uBar, k.b), uText, k.g), uLetter, k.r * uInk); }
      void main(){
        vec2 p = vUv * uRes, cell = floor(p), f = fract(p);
        float zoom = 1. / max(length(dFdx(p)), length(dFdy(p)));
        vec3 c = ink(texture2D(map, vUv).rgb);
        // Up close, every pixel is three separate lamps: red, green and blue.
        float close = smoothstep(4., 14., zoom);
        if (close > 0.) {
          vec3 one = ink(textureLod(map, (cell + .5) / uRes, 0.).rgb);
          float s = f.x * 3., i = floor(s); vec2 q = abs(vec2(fract(s) - .5, f.y - .5));
          float soft = clamp(3. / zoom, .012, .2);
          float lamp = smoothstep(.36 + soft, .36 - soft, q.x) * smoothstep(.43 + soft * .4, .43 - soft * .4, q.y);
          vec3 only = vec3(i == 0., i == 1., i == 2.);
          // Some of the backlight always leaks through, so a lamp that is off can still be seen.
          c = mix(c, (one * 1.55 + .035) * only * lamp + vec3(.0035, .004, .005), close);
        }
        gl_FragColor = vec4(c * uPower, 1.);
      }`,
  });
  onTheme((t) => (m.uniforms.uPower.value = 0.95 + 0.1 * t));
  return m;
}

function monitor(parent: THREE.Object3D) {
  const { w, h, at } = SCREEN;
  const g = put(parent, new THREE.Group(), [at.x, at.y, at.z]);
  const el = document.createElement('canvas');
  el.width = SCREEN.px;
  el.height = SCREEN.py;
  const c = el.getContext('2d', { willReadFrequently: true })!;
  const tex = new THREE.CanvasTexture(el);
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  const show = (letter: string, cursor: boolean, night = true) => {
    tex.needsUpdate = true;
    return drawNotes(c, letter, cursor, night);
  };
  const glass = screenMaterial(tex), face = sheet(g, glass, [0, 0, 0], w, h);
  face.castShadow = face.receiveShadow = false;
  const body = put(g, new THREE.Group());
  const bez = 0.055;
  for (const s of [-1, 1]) {
    box(body, mats.plastic, [s * (w / 2 + bez / 2), 0, -0.02], [bez, h + bez * 2, 0.07], 0.008);
    box(body, mats.plastic, [0, s * (h / 2 + bez / 2), -0.02], [w + bez * 2, bez, 0.07], 0.008);
  }
  box(body, mats.shell, [0, 0, -0.17], [w + 0.1, h + 0.1, 0.24], 0.07);
  box(body, mats.shell, [0, -0.3, -0.42], [1.4, 1.2, 0.3], 0.08);
  box(body, mats.aluminium, [0, -1.35, -0.55], [0.55, 2.6, 0.12], 0.04);
  box(body, mats.aluminium, [0, -at.y + 0.05, -0.35], [2.3, 0.07, 1.5], 0.03);
  bake(body);

  /** Find a pixel well inside the letter, so the last stop always lands on ink. */
  const pixelOf = (letter: string): THREE.Vector3 => {
    const x0 = show(letter, false) - 10, y0 = 490, W = 260, H = 200;
    const d = c.getImageData(x0, y0, W, H).data;
    let best = [130, 100], score = -1;
    for (let y = 6; y < H - 6; y += 2) for (let x = 6; x < W - 6; x += 2) {
      let s = 0;
      for (const [i, j] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) s += d[((y + j) * W + x + i) * 4];
      s -= Math.hypot(x - 80, y - 110) * 0.4;
      if (s > score) [best, score] = [[x, y], s];
    }
    const px = x0 + best[0] + 0.5, py = y0 + best[1] + 0.5;
    return new THREE.Vector3(at.x + (px / SCREEN.px - 0.5) * w, at.y + (0.5 - py / SCREEN.py) * h, at.z);
  };
  // A thin frame around the one pixel the story ends on.
  const ring = put(g, new THREE.Group());
  const p = w / SCREEN.px, white = new THREE.MeshBasicMaterial({ transparent: true });
  onTheme((t) => white.color.setRGB(mix(1.6, 1.5, t), mix(1.7, 1.35, t), mix(1.9, 1.05, t)));
  for (const s of [-1, 1]) {
    sheet(ring, white, [s * p * 0.54, 0, 0.0001], p * 0.07, p * 1.15).castShadow = false;
    sheet(ring, white, [0, s * p * 0.54, 0.0001], p * 1.15, p * 0.07).castShadow = false;
  }
  return { show, pixelOf, ring, frame: white, ink: glass.uniforms.uInk };
}

/** A keycap: a rounded box pinched towards its top. */
function capShape(w: number): THREE.BufferGeometry {
  const g = box(new THREE.Group(), mats.keycap, [0, 0, 0], [w, 0.09, KEY * 0.95], 0.02).geometry;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = (p.getY(i) + 0.045) / 0.09;
    p.setX(i, p.getX(i) - Math.sign(p.getX(i)) * k * 0.022);
    p.setZ(i, p.getZ(i) * (1 - k * 0.24) - k * 0.006);
  }
  // Share corners before working out which way each faces, or every small facet shows.
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const smooth = mergeVertices(g);
  smooth.computeVertexNormals();
  smooth.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(smooth.attributes.position.count * 2), 2));
  return smooth;
}

const ROWS: [string, number][][] = [
  [['esc', 1], ['', -0.5], ...['F1', 'F2', 'F3', 'F4'].map((s) => [s, 1] as [string, number]), ['', -0.25], ...['F5', 'F6', 'F7', 'F8'].map((s) => [s, 1] as [string, number]), ['', -0.25], ...['F9', 'F10', 'F11', 'F12'].map((s) => [s, 1] as [string, number]), ['del', 1]],
  [...'`1234567890-='].map((s) => [s, 1] as [string, number]).concat([['back', 2]], [['home', 1]]),
  ([['tab', 1.5]] as [string, number][]).concat([...'QWERTYUIOP[]'].map((s) => [s, 1]), [['\\', 1.5]], [['up', 1]]),
  ([['caps', 1.75]] as [string, number][]).concat([...'ASDFGHJKL;\''].map((s) => [s, 1]), [['enter', 2.25]], [['down', 1]]),
  ([['shift', 2.25]] as [string, number][]).concat([...'ZXCVBNM,./'].map((s) => [s, 1]), [['shift', 1.75]], [['↑', 1]], [['end', 1]]),
  [['ctrl', 1.25], ['alt', 1.25], ['', -0.001], ['cmd', 1.25], [' ', 6.25], ['alt', 1], ['fn', 1], ['ctrl', 1], ['←', 1], ['↓', 1], ['→', 1]],
];

async function keyboard(parent: THREE.Object3D) {
  const g = put(parent, new THREE.Group(), BOARD_AT, [0.07, 0, 0]);
  const W = 16 * KEY, H = 6.3 * KEY;
  const spots: { name: string; x: number; z: number; w: number }[] = [];
  ROWS.forEach((row, r) => {
    let x = -W / 2;
    const z = -H / 2 + KEY / 2 + r * KEY + (r ? 0.3 * KEY : 0);
    for (const [name, w] of row) {
      if (w > 0) spots.push({ name, x: x + (w * KEY) / 2, z, w: w * KEY });
      x += Math.abs(w) * KEY;
    }
  });
  const K = 2048 / W;
  const print = canvas(2048, Math.ceil(H * K), (c) => {
    c.setTransform(K, 0, 0, K, (W / 2) * K, (H / 2) * K);
    c.fillStyle = RED;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const s of spots) {
      const one = s.name.length === 1;
      c.font = `500 ${one ? 0.082 : 0.042}px ${SANS}`;
      c.fillText(s.name, s.x, s.z);
    }
  });
  await breathe();
  const ink = (base: [string, string], text: [string, string]) => printed(print, { base, r: text, g: text, b: text }, { rough: 0.68, lit: [0.12, 0], polygonOffset: true, polygonOffsetFactor: -1 });
  const pale = ink(['#222932', '#efe2c6'], ['#a9b8c9', '#4a3324']), tinted = ink(['#161b21', '#8d9b75'], ['#a9b8c9', '#f6ead0']);
  const top = (s: { x: number; z: number; w: number }) => {
    const q = new THREE.PlaneGeometry(s.w - 0.098, KEY * 0.56);
    const uv = q.attributes.uv, p = q.attributes.position;
    for (let i = 0; i < 4; i++) uv.setXY(i, 0.5 + (s.x + p.getX(i)) / W, 0.5 - (s.z - p.getY(i)) / H);
    return q;
  };
  const fixed = put(g, new THREE.Group());
  box(fixed, mats.shell, [0, 0.055, 0], [W + 0.16, 0.11, H + 0.16], 0.035);
  box(fixed, mats.shellDark, [0, 0.112, 0], [W + 0.02, 0.012, H + 0.02]);
  /** The keys that can be pressed. Their caps are one mesh, so that forty-odd loose keys cost no more to draw than one. */
  const loose = spots.filter((s) => KEYS.has(s.name.toLowerCase())), keys = new Map<string, { x: number; z: number; i: number; wide: number; face: THREE.Mesh }>(), caps = new Map<number, THREE.BufferGeometry>();
  const cap = copies(g, capShape(KEY - 0.012), mats.keycap, loose.map((s) => ({ at: [s.x, 0.18, s.z], size: [s.w / KEY, 1, 1] })));
  for (const s of spots) {
    const i = loose.indexOf(s), side = !/^.$/.test(s.name);
    if (i >= 0) {
      keys.set(s.name.toLowerCase(), { x: s.x, z: s.z, i, wide: s.w / KEY, face: mesh(g, top(s), pale, [s.x, 0.2262, s.z - 0.006], [-Math.PI / 2, 0, 0]) });
      continue;
    }
    const key = put(fixed, new THREE.Group(), [s.x, 0.18, s.z]);
    mesh(key, caps.get(s.w) ?? caps.set(s.w, capShape(s.w - 0.012)).get(s.w)!, side ? mats.keycapAlt : mats.keycap);
    mesh(key, top(s), side ? tinted : pale, [0, 0.0462, -0.006], [-Math.PI / 2, 0, 0]);
  }
  bake(fixed);

  // What sits under one keycap: a housing, a plunger, a spring and two strips of metal that meet.
  const works = put(g, new THREE.Group());
  const stem = put(works, new THREE.Group());
  box(stem, mats.bookA, [0, -0.07, 0], [0.07, 0.06, 0.06], 0.006);
  box(stem, mats.bookA, [0, -0.12, 0], [0.034, 0.06, 0.034], 0.004);
  box(stem, mats.bookA, [0.042, -0.115, 0], [0.018, 0.045, 0.03], 0.004);
  const spring = mesh(works, new THREE.BufferGeometry(), mats.steel);
  box(works, mats.plastic, [0, -0.262, 0], [0.155, 0.03, 0.15], 0.01);
  rod(works, mats.plastic, [0, -0.235, 0], 0.012, 0.03);
  const casing = box(works, mats.glass, [0, -0.17, 0], [0.155, 0.16, 0.15], 0.012);
  casing.renderOrder = 4;
  const fixedLeaf = box(works, mats.copper, [0.069, -0.17, 0], [0.004, 0.13, 0.05]);
  const leaf = put(works, new THREE.Group(), [0.056, -0.235, 0]);
  box(leaf, mats.copper, [0, 0.055, 0], [0.004, 0.11, 0.05]);
  for (const x of [0.056, 0.069]) box(works, mats.copper, [x, -0.3, 0], [0.005, 0.06, 0.02]);
  rod(works, mats.gold, [0.0665, -0.142, 0], 0.008, 0.005, [0, 0, Math.PI / 2], 12);
  const spark = mesh(works, new THREE.SphereGeometry(0.0085, 12, 8), new THREE.MeshBasicMaterial());
  spark.castShadow = false;
  works.visible = false;

  type Key = NonNullable<ReturnType<typeof keys.get>>;
  const spot = new THREE.Matrix4();
  const raise = (k: Key, y: number) => {
    k.face.position.y = y + 0.0462;
    cap.setMatrixAt(k.i, spot.makeScale(k.wide, 1, 1).setPosition(k.x, y, k.z));
    cap.instanceMatrix.needsUpdate = true;
  };
  let current: Key | undefined;
  /** `lift` raises the key and its switch out of the keyboard; `down` presses it, 0 to 1. */
  const pose = (letter: string, lift: number, down: number) => {
    const key = keys.get(letter)!;
    if (current && current !== key) raise(current, 0.18);
    current = key;
    const travel = down * 0.04, y = 0.18 + lift * 0.62;
    works.visible = lift > 0.01;
    works.position.set(key.x, y, key.z);
    raise(key, y - travel);
    stem.position.y = -travel;
    if (!works.visible) return;
    const turns: V3[] = [], floor = -0.24, ceiling = -0.105 - travel;
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2 * 6;
      turns.push([Math.cos(a) * 0.027, floor + (i / 90) * (ceiling - floor), Math.sin(a) * 0.027]);
    }
    spring.geometry.dispose();
    spring.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(turns.map((p) => new THREE.Vector3(...p))), 180, 0.0032, 6);
    // The plunger's shoulder holds the springy strip away until the key is most of the way down.
    const touch = Math.min(1, Math.max(0, (down - 0.45) / 0.35));
    leaf.rotation.z = 0.075 * (1 - touch) - 0.075 * touch;
    (spark.material as THREE.MeshBasicMaterial).color.copy(letterColor.value).multiplyScalar(touch >= 1 ? 6 : 0);
    spark.visible = touch >= 1;
    spark.position.set(0.062, -0.142, 0.012);
  };
  fixedLeaf.castShadow = false;
  const where = (letter: string, lift: number) => {
    const k = keys.get(letter)!;
    return new THREE.Vector3(k.x, 0.18 + lift * 0.62, k.z).applyEuler(g.rotation).add(g.position);
  };
  return { pose, where };
}

function lamp(parent: THREE.Object3D): void {
  const g = put(parent, new THREE.Group(), [-5.35, 0, 0.1]);
  rod(g, mats.lampBody, [0, 0.05, 0], 0.62, 0.1, undefined, 48);
  rod(g, mats.lampBody, [0, 0.12, 0], 0.09, 0.08);
  tube(g, mats.lampBody, [[0, 0.1, 0], [-0.14, 1.4, 0], [-0.1, 2.7, 0.05], [0.4, 3.5, 0.2], [1.0, 3.62, 0.45]], 0.035, 10);
  const head = put(g, new THREE.Group(), [1.05, 3.5, 0.48], [0.25, 0, -0.32]);
  const curve = [[0.1, 0.32], [0.16, 0.3], [0.3, 0.12], [0.52, -0.26], [0.535, -0.27], [0.5, -0.255], [0.28, 0.1], [0.1, 0.24]].map(([x, y]) => new THREE.Vector2(x, y));
  mesh(head, new THREE.LatheGeometry(curve, 48), Object.assign(mats.lampBody.clone(), { side: THREE.DoubleSide, color: mats.lampBody.color })).castShadow = false;
  const bulb = mesh(head, new THREE.SphereGeometry(0.13, 20, 14), mats.lampGlow, [0, -0.05, 0]);
  bulb.castShadow = false;
}

function cup(parent: THREE.Object3D, clock: { value: number }): void {
  const g = put(parent, new THREE.Group(), [-4.15, 0, 2.05]);
  const line = (pts: number[][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 56);
  mesh(g, line([[0, 0.02], [0.5, 0.02], [0.72, 0.09], [0.74, 0.11], [0.5, 0.06], [0, 0.05]]), mats.ceramic);
  mesh(g, line([[0, 0.06], [0.24, 0.06], [0.3, 0.1], [0.4, 0.34], [0.425, 0.62], [0.41, 0.63], [0.385, 0.6], [0.36, 0.34], [0, 0.2]]), mats.ceramic);
  mesh(g, new THREE.CircleGeometry(0.39, 48), mats.coffee, [0, 0.54, 0], [-Math.PI / 2, 0, 0]);
  tube(g, mats.ceramic, [[0.38, 0.52, 0], [0.6, 0.53, 0], [0.64, 0.36, 0], [0.55, 0.24, 0], [0.36, 0.22, 0]], 0.04, 12);
  const steam = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: clock, uDay: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.);
      vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; c.xyz += vec3(1., 0., 0.) * position.x + up * position.y; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `varying vec2 vUv; uniform float uTime, uDay; ${NOISE}
      void main(){ vec2 p = vUv; p.x += (noise(vec2(p.y * 2.2 - uTime * .22, 3.)) - .5) * .5 * p.y;
        float body = smoothstep(.34, 0., abs(p.x - .5)) * smoothstep(0., .12, p.y) * smoothstep(1., .25, p.y);
        float w = smoothstep(.42, .72, fbm(vec2(p.x * 5., p.y * 2.6 - uTime * .32)));
        gl_FragColor = vec4(mix(vec3(.3, .36, .46), vec3(1.5, 1.25, .92), uDay), body * w * mix(.3, .5, uDay)); }`,
  });
  onTheme((t) => (steam.uniforms.uDay.value = t));
  const s = mesh(g, new THREE.PlaneGeometry(0.9, 1.7), steam, [0, 1.35, 0]);
  s.renderOrder = 6;
}

function plant(parent: THREE.Object3D): void {
  const g = put(parent, new THREE.Group(), [2.2, 0, -2.9]);
  const pot = [[0, 0], [0.42, 0], [0.55, 0.9], [0.6, 0.92], [0.6, 1.02], [0.5, 1.02], [0.48, 0.85], [0, 0.85]].map(([x, y]) => new THREE.Vector2(x, y));
  mesh(g, new THREE.LatheGeometry(pot, 40), mats.ceramic);
  const rand = seeded(9);
  const leaf = new THREE.PlaneGeometry(0.42, 1, 4, 8);
  const p = leaf.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) + 0.5;
    p.setX(i, p.getX(i) * Math.sin(Math.min(1, v * 1.02) * Math.PI) ** 0.8);
    p.setZ(i, -v * v * 0.34 + Math.abs(p.getX(i)) * 0.35);
    p.setY(i, v);
  }
  leaf.computeVertexNormals();
  const leaves = [];
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4, tilt = 0.12 + rand() * 0.62, reach = 0.7 + rand() * 0.7;
    const base: V3 = [Math.sin(a) * 0.1, 0.85, Math.cos(a) * 0.1];
    const len = 0.4 + rand() * 1.0;
    const tip: V3 = [base[0] + Math.sin(a) * Math.sin(tilt) * len, base[1] + Math.cos(tilt) * len, base[2] + Math.cos(a) * Math.sin(tilt) * len];
    tube(g, mats.leaf, [base, [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2 + 0.08, (base[2] + tip[2]) / 2], tip], 0.011, 5);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt + 0.25, a, 0, 'YXZ')));
    leaves.push({ at: tip, size: [reach * 0.8, reach * 0.75, reach] as V3, turn: [e.x, e.y, e.z] as V3 });
  }
  bake(g);
  copies(g, leaf, mats.leaf, leaves);
}

export async function buildRoom(scene: THREE.Scene, clock: { value: number }) {
  const g = put(scene, new THREE.Group());
  const grain = woodGrain(3);
  await breathe();
  const desk = printed(grain, { base: ['#2a1c14', '#c89a66'], r: ['#120b07', '#8f5f35'], g: ['#000', '#000'], b: ['#0a0604', '#6d4524'] }, { rough: 0.46, clearcoat: 0.12, clearcoatRoughness: 0.4 });
  box(g, desk, [0, -0.16, -0.1], [15, 0.32, 7.6], 0.05);
  // Drawers underneath
  box(g, mats.frame, [0, -4.4, -0.5], [14.4, 8.2, 6], 0.05);
  for (const x of [-4.75, 0, 4.75]) for (const y of [-1.35, -3.25, -5.6]) box(g, mats.frame, [x, y, 2.54], [4.6, y < -4 ? 2.6 : 1.7, 0.12], 0.03);
  // Wall with the window cut out of it
  const wallZ = -4.6, win = { x0: -7.4, x1: 1.6, y0: 0.9, y1: 7.4 };
  box(g, mats.wall, [0, (win.y0 - 40) / 2, wallZ], [160, win.y0 + 40, 0.3]);
  box(g, mats.wall, [0, win.y1 + 20, wallZ], [160, 40, 0.3]);
  box(g, mats.wall, [(win.x1 + 80) / 2, 4, wallZ], [80 - win.x1, 8, 0.3]);
  box(g, mats.wall, [(win.x0 - 80) / 2, 4, wallZ], [80 + win.x0, 8, 0.3]);
  // The rest of the room, for those who look past the back of the computer.
  box(g, mats.wall, [0, 0, 45], [80, 80, 0.3]).castShadow = false;
  for (const x of [-40, 40]) box(g, mats.wall, [x, 0, 20], [0.3, 80, 50]).castShadow = false;
  const mid = (win.x0 + win.x1) / 2, tall = win.y1 - win.y0;
  const frame = put(g, new THREE.Group());
  for (const x of [win.x0, win.x0 + 3, win.x1 - 3, win.x1]) box(frame, mats.frame, [x, win.y0 + tall / 2, wallZ + 0.1], [0.2, tall, 0.34], 0.03);
  for (const y of [win.y0, win.y0 + tall * 0.64, win.y1]) box(frame, mats.frame, [mid, y, wallZ + 0.1], [win.x1 - win.x0 + 0.2, 0.18, 0.34], 0.03);
  box(frame, mats.frame, [mid, win.y0 - 0.06, wallZ + 0.4], [win.x1 - win.x0 + 0.7, 0.12, 0.9], 0.03);
  bake(frame);
  await breathe();
  const view = sheet(g, outside(clock), [mid, win.y0 + tall / 2, wallZ - 1.2], win.x1 - win.x0 + 5, tall + 3.2);
  view.castShadow = view.receiveShadow = false;
  // The wall blocks sunlight only where there is wall, so the window's shape falls across the desk.
  const things = put(g, new THREE.Group());
  // Mouse on its mat
  box(things, mats.cloth, [1.35, 0.012, 1.85], [2.1, 0.024, 1.75], 0.01);
  const body = new THREE.SphereGeometry(1, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  const mp = body.attributes.position;
  for (let i = 0; i < mp.count; i++) {
    const x = mp.getX(i), h = mp.getY(i), z = mp.getZ(i);
    // Squarer than an egg, narrower at the waist, highest towards the palm.
    const sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72;
    mp.setXYZ(i, sq(x) * (0.3 - 0.03 * Math.cos(z * 2.6)), 0.03 + Math.min(1, h * 1.25) ** 0.6 * (0.21 + 0.07 * z - 0.05 * z * z), sq(z) * 0.56);
  }
  body.computeVertexNormals();
  mesh(things, body, mats.shell, [1.35, 0, 1.85]);
  rod(things, mats.plastic, [1.35, 0.178, 1.55], 0.055, 0.04, [0, 0, Math.PI / 2], 24);
  box(things, mats.mesh, [1.35, 0.186, 1.5], [0.012, 0.04, 0.4], 0, [-0.2, 0, 0]);
  lamp(things);
  // A pair of small speakers under the monitor
  for (const x of [-2.1, 2.1]) {
    const g = put(things, new THREE.Group(), [SCREEN.at.x + x, 0, -1.15], [0, -x * 0.1, 0]);
    box(g, mats.shell, [0, 0.46, 0], [0.62, 0.86, 0.6], 0.05);
    for (const [y, r] of [[0.33, 0.21], [0.7, 0.085]]) {
      const cone = [[0, -0.05], [r * 0.3, -0.055], [r * 0.32, -0.07], [r * 0.82, -0.005], [r * 0.9, 0.012], [r, 0], [r * 1.12, 0.006], [r * 1.14, 0]].map(([a, b]) => new THREE.Vector2(a, b));
      mesh(g, new THREE.LatheGeometry(cone, 40), mats.mesh, [0, y, 0.302], [Math.PI / 2, 0, 0]);
      mesh(g, new THREE.SphereGeometry(r * 0.3, 20, 10, 0, 7, 0, 1.4), mats.shellDark, [0, y, 0.255 + r * 0.05], [Math.PI / 2, 0, 0]);
    }
  }
  // A shelf above the computer
  const shelf = put(things, new THREE.Group(), [5.4, 6.35, -4.05]);
  box(shelf, mats.frame, [0, 0, 0], [5.4, 0.14, 0.95], 0.02);
  for (const x of [-1.9, 1.9]) box(shelf, mats.lampBody, [x, -0.28, -0.1], [0.06, 0.45, 0.06], 0.01);
  const row: [THREE.Material, number, number, number][] = [[mats.bookA, 0.24, 1.05, 0], [mats.bookB, 0.3, 1.2, 0], [mats.keycapAlt, 0.18, 0.95, 0], [mats.bookA, 0.22, 1.12, 0], [mats.bookB, 0.2, 1.0, -0.22]];
  let sx = -2.2;
  for (const [m, w, h, lean] of row) {
    box(shelf, m, [sx + w / 2, 0.07 + h / 2, 0], [w, h, 0.72], 0.015, [0, 0, lean]);
    sx += w + 0.02;
  }
  for (const [x, r, h] of [[0.2, 0.24, 0.62], [0.85, 0.24, 0.62], [1.5, 0.3, 0.42]]) {
    rod(shelf, x > 1 ? mats.ceramic : mats.glass, [x, 0.07 + h / 2, 0], r, h, undefined, 32);
    if (x < 1) {
      rod(shelf, mats.coffee, [x, 0.07 + h * 0.36, 0], r * 0.92, h * 0.68, undefined, 32);
      rod(shelf, mats.lampBody, [x, 0.11 + h, 0], r * 1.04, 0.09, undefined, 32);
    }
  }
  plant(g);
  cup(g, clock);
  const books: [THREE.Material, number, number][] = [[mats.bookB, 0.26, 0.1], [mats.bookA, 0.2, -0.12], [mats.keycapAlt, 0.16, 0.22]];
  let y = 0;
  for (const [m, h, a] of books) {
    box(things, m, [-6.1, y + h / 2, -1.7], [1.55, h, 1.1], 0.015, [0, a, 0]);
    box(things, mats.pageEdge, [-6.1 + 0.03, y + h / 2, -1.7], [1.52, h * 0.78, 1.07], 0.004, [0, a, 0]);
    y += h;
  }

  // Dust in the sunlight
  const rand = seeded(31);
  const motes = new Float32Array(240 * 3).map((_, i) => [rand() * 13 - 7, rand() * 5, rand() * 7 - 3.5][i % 3]);
  const dustShape = new THREE.BufferGeometry();
  dustShape.setAttribute('position', new THREE.BufferAttribute(motes, 3));
  const dust = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: clock, uDay: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `uniform float uTime, uPx; varying float vA; void main(){ vec3 p = position; float k = position.x * 7.;
      p += vec3(sin(uTime * .11 + k), sin(uTime * .07 + k * 2.) * .7, cos(uTime * .09 + k * 3.)) * .5;
      vec4 v = modelViewMatrix * vec4(p, 1.); vA = .35 + .65 * sin(uTime * .5 + k * 5.) ; gl_Position = projectionMatrix * v; gl_PointSize = uPx * 26. / -v.z; }`,
    fragmentShader: 'uniform float uDay; varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .78, .45) * uDay * max(vA, 0.) * .5 * smoothstep(.5, .1, d), 1.); }',
  });
  onTheme((t) => (dust.uniforms.uDay.value = t));
  const points = new THREE.Points(dustShape, dust);
  points.frustumCulled = false;
  g.add(points);

  // Lamplight pooling on the desk at night
  const spot = new THREE.SpotLight('#ffb468', 0, 13, 0.82, 0.75, 1.7);
  spot.position.set(-4.3, 3.35, 0.6);
  spot.target.position.set(-3.1, 0, 1.6);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.002;
  spot.shadow.radius = 4;
  spot.shadow.autoUpdate = false;
  spot.shadow.needsUpdate = true;
  g.add(spot, spot.target);
  onTheme((t) => (spot.intensity = 300 * (1 - t) ** 2));

  await breathe();
  const screen = monitor(g);
  await breathe();
  return { monitor: screen, keyboard: await keyboard(g) };
}

