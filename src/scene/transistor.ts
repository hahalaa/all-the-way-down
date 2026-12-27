/**
 * One transistor. Units are 10 nm. It starts flat, as chips were made until about 2011, then folds up
 * into the fin shape used since. Sizes follow a published fin design: 7 nm wide, 46 nm tall, 18 nm gate.
 */
import * as THREE from 'three';
import { backdrop, dataColor, glow, letterColor, mix, onTheme, uniformPair } from './look';
import { box, clamp, copies, put, ramp, seeded, unitBox, type Spot, type V3 } from './kit';
import { conduction, SUPPLY } from '../model/logic';
import type { World } from './stage';

const TOP = 0.35, SIDE = 4.6, GATE = 0.95, REACH = 3.9;
const UNFOLDED = 2 * (TOP + SIDE);

/** Follow the silicon surface: `u` runs across it, `fold` goes from flat (0) to wrapped (1). Returns position and outward normal. */
function surface(u: number, fold: number, out: number): [number, number] {
  const a = (fold * Math.PI) / 2, s = Math.sign(u), over = Math.abs(u) - TOP;
  if (over <= 0) return [u, out];
  const c = Math.cos(a), n = Math.sin(a);
  // Round the corner so a skin of any thickness stays closed.
  return [s * (TOP + over * c + out * n), -over * n + out * c];
}

/** A skin wrapped over the surface, from `inner` to `outer` thickness, running along z. */
class Skin {
  readonly mesh: THREE.Mesh;
  private us: number[] = [];
  constructor(parent: THREE.Object3D, m: THREE.Material, private inner: number, private outer: number, private z0: number, private z1: number, private span = TOP + SIDE) {
    const g = new THREE.BufferGeometry();
    for (let i = 0; i <= 6; i++) this.us.push(-this.span + ((this.span - TOP) * i) / 6);
    this.us.push(-TOP + 1e-4, TOP - 1e-4);
    for (let i = 0; i <= 6; i++) this.us.push(TOP + ((this.span - TOP) * i) / 6);
    // Four long faces plus two ends, each with its own corners so the edges stay crisp.
    const quads = (this.us.length - 1) * 4 + 2;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(quads * 6 * 3), 3));
    this.mesh = put(parent, new THREE.Mesh(g, m));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  shape(fold: number, grow = 1): void {
    const p = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    let n = 0;
    const tri = (a: V3, b: V3, c: V3, d: V3) => {
      for (const v of [a, b, c, a, c, d]) p.setXYZ(n++, ...v);
    };
    const outer = this.inner + (this.outer - this.inner) * grow;
    const at = (u: number, o: number, z: number): V3 => {
      const [x, y] = surface(u, fold, o);
      return [x, y, z];
    };
    const { us, z0, z1, inner } = this;
    for (let i = 0; i < us.length - 1; i++) {
      const a = us[i], b = us[i + 1];
      tri(at(a, outer, z1), at(b, outer, z1), at(b, outer, z0), at(a, outer, z0));
      tri(at(a, inner, z0), at(b, inner, z0), at(b, inner, z1), at(a, inner, z1));
      tri(at(a, inner, z1), at(b, inner, z1), at(b, outer, z1), at(a, outer, z1));
      tri(at(b, inner, z0), at(a, inner, z0), at(a, outer, z0), at(b, outer, z0));
    }
    const e = us.at(-1)!, s = us[0];
    tri(at(e, inner, z1), at(e, inner, z0), at(e, outer, z0), at(e, outer, z1));
    tri(at(s, inner, z0), at(s, inner, z1), at(s, outer, z1), at(s, outer, z0));
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/** The silicon itself: a block whose top is the surface above and whose floor sinks as the sides fold down. */
class Body {
  readonly mesh: THREE.Mesh;
  constructor(parent: THREE.Object3D, m: THREE.Material, private z0: number, private z1: number) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 6 * 3 * 3), 3));
    this.mesh = put(parent, new THREE.Mesh(g, m));
    this.mesh.receiveShadow = this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }
  shape(fold: number): void {
    const p = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const [ex, ey] = surface(TOP + SIDE, fold, -0.02);
    const line: [number, number][] = [[-ex, ey], [-TOP, -0.02], [TOP, -0.02], [ex, ey]];
    let n = 0;
    const quad = (a: V3, b: V3, c: V3, d: V3) => {
      for (const v of [a, b, c, a, c, d]) p.setXYZ(n++, ...v);
    };
    for (let i = 0; i < 3; i++) {
      const [ax, ay] = line[i], [bx, by] = line[i + 1];
      quad([ax, ay, this.z1], [bx, by, this.z1], [bx, by, this.z0], [ax, ay, this.z0]);
      quad([ax, -SIDE - 0.02, this.z1], [bx, -SIDE - 0.02, this.z1], [bx, by, this.z1], [ax, ay, this.z1]);
      quad([bx, -SIDE - 0.02, this.z0], [ax, -SIDE - 0.02, this.z0], [ax, ay, this.z0], [bx, by, this.z0]);
    }
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

const COUNT = 1100;

export function buildTransistor(clock: { value: number }): World & {
  pose(c: { fold: number; volts: number }, dt: number, close: number): void;
  /** Where each named part is now. */
  outlines(): Record<'gate' | 'source' | 'drain' | 'silicon', THREE.Box3>;
} {
  const scene = new THREE.Scene();
  const fog = new THREE.Fog('#000', 30, 420);
  scene.fog = fog;
  backdrop(scene, ['#1a3050', '#edcf9c'], ['#070d18', '#c99d63']);
  const air = uniformPair('#1a3050', '#edcf9c');
  onTheme(() => fog.color.copy(air.value));

  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 160 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.06;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  const blue = new THREE.Color('#9cbcff').multiplyScalar(1.7), gold = new THREE.Color('#ffd7a0').multiplyScalar(4.4);
  onTheme((t) => {
    sun.color.copy(blue).lerp(gold, t);
    sun.position.set(mix(26, -46, t), mix(52, 34, t), mix(10, 34, t));
  });
  const warm = put(scene, new THREE.PointLight('#ffb070', 1, 60, 1.5), [-15, 9, 12]);
  onTheme((t) => (warm.intensity = 320 * (1 - t)));

  const paint = (night: string, day: string, r: number, m: number, extra: THREE.MeshPhysicalMaterialParameters = {}) => {
    const k = new THREE.MeshPhysicalMaterial({ roughness: r, metalness: m, ...extra });
    const c = uniformPair(night, day);
    onTheme(() => k.color.copy(c.value));
    return k;
  };
  const silicon = paint('#3a5678', '#a9b795', 0.22, 0.1, { clearcoat: 0.7, clearcoatRoughness: 0.15 });
  const doped = paint('#6a8fb8', '#cf8f4a', 0.3, 0.1, { clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const oxide = paint('#d8ecff', '#fff0cf', 0.08, 0, { transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
  const metal = paint('#8c9bb0', '#b9a98c', 0.3, 0.8, { side: THREE.DoubleSide });
  const contact = paint('#93a4b8', '#d9c7a8', 0.42, 0.75);
  const wire = paint('#a85f36', '#c98553', 0.32, 1);
  const glassy = paint('#16202e', '#d9bd92', 0.55, 0.05);
  // The gate wears the letter's colour while its bit is 1.
  const hot = { value: 0 };
  metal.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uHot: hot, uLetter: letterColor, uGlow: glow });
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uHot, uGlow; uniform vec3 uLetter;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, uLetter, uHot); metalnessFactor *= 1. - uHot; totalEmissiveRadiance += uLetter * uHot * uGlow * .1;');
  };

  // --- The transistor
  const one = put(scene, new THREE.Group());
  const body = new Body(one, silicon, -REACH, REACH);
  const source = new Skin(one, doped, -0.02, 0.05, -REACH, -GATE - 0.25), drain = new Skin(one, doped, -0.02, 0.05, GATE + 0.25, REACH);
  const insulator = new Skin(one, oxide, 0.02, 0.2, -GATE, GATE);
  const gate = new Skin(one, metal, 0.21, 1.25, -GATE, GATE);
  // The path the electrons make: nothing while the gate is off, a glowing sheet under it when it is on.
  const path = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  onTheme((t) => path.color.copy(dataColor.value).multiplyScalar(mix(0.42, 2.6, t)));
  const channel = new Skin(one, path, 0, 0.03, -GATE - 0.25, GATE + 0.25);
  channel.mesh.castShadow = false;
  channel.mesh.renderOrder = 2;
  const floor = box(one, glassy, [0, -SIDE - 0.52, 0], [600, 1, 600]);
  floor.castShadow = false;
  // Metal plugs that bring current in and carry it away, and the wire that sets the gate's voltage.
  const plugs = [-1, 1].map((s) => box(one, contact, [0, 3.1, s * (GATE + 1.9)], [2.4, 6, 1.4], 0.12));
  const gateWire = box(one, metal, [0, 4.3, 0], [1.2, 6.2, 1.2], 0.12);

  // --- Its neighbours: the same thing again, out to the horizon
  const crowd = put(scene, new THREE.Group());
  const fins: Spot[] = [], gates: Spot[] = [], tops: Spot[] = [];
  const PF = 3.4, PG = 5.4, OUT = 46;
  for (let i = -OUT; i <= OUT; i++) if (Math.abs(i) > 3) fins.push({ at: [i * PF, -SIDE / 2, 0], size: [0.7, SIDE, 2 * OUT * PF] });
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) if (i) fins.push({ at: [i * PF, -SIDE / 2, s * (OUT * PF + 14)], size: [0.7, SIDE, 2 * OUT * PF] });
  for (let i = -28; i <= 28; i++) {
    if (Math.abs(i) > 2) gates.push({ at: [0, -1.7, i * PG], size: [2 * OUT * PF, 5.6, 1.9] });
    else for (const s of [-1, 1]) gates.push({ at: [s * (OUT * PF * 0.5 + 9), -1.7, i * PG], size: [OUT * PF, 5.6, 1.9] });
    for (let k = -14; k <= 14; k++) if (Math.abs(i) > 3 || Math.abs(k) > 2) tops.push({ at: [k * PF * 3 + ((i * 7) % 3) * PF, 2, (i + 0.5) * PG], size: [2.2, 4.5, 1.5] });
  }
  // Their own copies of the materials, because they fade in and out on the way past.
  const far = [silicon, wire, contact].map((m) => {
    const copy = m.clone();
    onTheme(() => copy.color.copy(m.color));
    return copy;
  });
  copies(crowd, unitBox, far[0], fins);
  copies(crowd, unitBox, far[1], gates);
  copies(crowd, unitBox, far[2], tops);

  // --- Wiring overhead, with a clearing above the transistor. Each layer runs across the one below and is thicker.
  const layers: Spot[] = [];
  const VIEW = { yaw: 0.78, pitch: 0.36 };
  const way: V3 = [Math.sin(VIEW.yaw) * Math.cos(VIEW.pitch), Math.sin(VIEW.pitch), Math.cos(VIEW.yaw) * Math.cos(VIEW.pitch)];
  /** The stretch of a wire that has to be left out, along its own length. */
  const shaft = (alongX: boolean, across: number, height: number, w: number, tall: number, gap: number): [number, number] => {
    let from = Infinity, to = -Infinity;
    if (Math.abs(across) < gap) [from, to] = [-gap, gap];
    for (let s = 0; s < 1400; s += 8) {
      const r = 14 + s * 0.3, along = way[alongX ? 0 : 2] * s;
      if (Math.abs(way[alongX ? 2 : 0] * s - across) > r + w || Math.abs(way[1] * s - height) > r + tall) continue;
      from = Math.min(from, along - r);
      to = Math.max(to, along + r);
    }
    return [from, to];
  };
  const rand = seeded(12);
  let y = 7;
  for (let l = 0; l < 9; l++) {
    const w = 1.8 * 1.42 ** l, pitch = w * 2, tall = w * 1.7, gap = 16 + l * 7;
    const count = Math.min(40, Math.floor(420 / pitch));
    for (let i = -count; i <= count; i++) {
      const across = i * pitch;
      let z = -430;
      while (z < 430) {
        const len = 30 + rand() * 240 * (1 + l * 0.2), end = Math.min(430, z + len);
        const a = z, b = end - pitch;
        z = end;
        // Leave the middle open to the sky, and a shaft for the camera to come down.
        const [from, to] = shaft(l % 2 === 1, across, y + tall / 2, w, tall, gap);
        const pieces: [number, number][] = a < to && b > from ? [[a, from - rand() * 9], [to + rand() * 9, b]] : [[a, b]];
        for (const [p, q] of pieces) if (q - p > w) layers.push({ at: l % 2 ? [(p + q) / 2, y + tall / 2, across] : [across, y + tall / 2, (p + q) / 2], size: l % 2 ? [q - p, tall, w] : [w, tall, q - p] });
      }
    }
    y += tall * 2.1;
  }
  copies(crowd, unitBox, far[1], layers).castShadow = false;
  for (const m of far) m.transparent = true;
  for (const o of crowd.children) o.renderOrder = -1;

  // --- Electrons
  const shape = new THREE.BufferGeometry();
  const spots = new Float32Array(COUNT * 3), kinds = new Float32Array(COUNT);
  shape.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  shape.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
  const dots = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uColor: dataColor, uGlow: glow, uPx: { value: 1 }, uTime: clock, uDay: { value: 0 } },
    vertexShader: `attribute float aKind; varying float vK; uniform float uPx; void main(){ vK = aKind; vec4 v = modelViewMatrix * vec4(position, 1.);
      gl_Position = projectionMatrix * v; gl_PointSize = clamp(uPx * .19 / -v.z, 1.5, 30.); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uGlow, uDay; varying float vK; void main(){ vec2 p = gl_PointCoord - .5; float d = length(p);
      if (d > .5) discard; float ball = .55 + .75 * smoothstep(.45, 0., length(p + vec2(.13, .15)));
      vec3 c = uColor * mix(uGlow * .42, ball * 1.15, uDay) * mix(.75, 1.25, vK);
      gl_FragColor = vec4(c, smoothstep(.5, mix(.12, .4, uDay), d)); }`,
  });
  onTheme((t) => (dots.uniforms.uDay.value = t));
  const cloud = new THREE.Points(shape, dots);
  cloud.frustumCulled = false;
  cloud.renderOrder = 3;
  // Neighbours hide what is behind them even while they fade, so then the electrons are also drawn before them.
  const under = cloud.clone();
  under.renderOrder = -2;
  one.add(cloud, under);
  const r2 = seeded(8);
  const electrons = Array.from({ length: COUNT }, (_, i) => ({
    u: (r2() - 0.5) * UNFOLDED * 0.98, z: (r2() < 0.5 ? -1 : 1) * (GATE + r2() * (REACH - GATE)), deep: r2(), rank: i / COUNT, vz: 0, vu: 0,
  }));

  const pose = (c: { fold: number; volts: number }, dt: number, close: number) => {
    const { fold } = c;
    body.shape(fold);
    source.shape(fold);
    drain.shape(fold);
    insulator.shape(fold);
    gate.shape(fold);
    const on = conduction(c.volts);
    channel.shape(fold);
    path.opacity = 0.85 * on;
    hot.value = ramp(c.volts, 0.05, SUPPLY);
    // Neighbours stay low until the transistor is folded and the camera draws back.
    crowd.visible = close < 0.98;
    for (const m of far) m.opacity = ramp(close, 0.98, 0.6);
    under.visible = crowd.visible && far[0].opacity < 1;
    crowd.scale.y = Math.max(0.001, 1 - close);
    crowd.position.y = -SIDE * close;
    // While it lies flat, the contacts stand at the far side so nothing hides the strip.
    for (const p of plugs) {
      p.scale.y = mix(0.4, 1, fold);
      p.position.x = mix(-2.9, 0, fold);
      p.position.y = mix(1.3, 3.1, fold);
    }
    gateWire.scale.y = mix(0.5, 1, fold);
    gateWire.position.x = mix(-3.9, 0, fold);
    gateWire.position.y = mix(2.75, 4.3, fold);

    const step = Math.min(dt, 0.04);
    electrons.forEach((e, i) => {
      // Heat keeps every electron jittering, whatever the voltage. Under the gate the drift is about 80 nm in a picosecond.
      e.vu += (Math.random() - 0.5) * 90 * step - e.vu * 6 * step;
      e.vz += (Math.random() - 0.5) * 90 * step - e.vz * 6 * step;
      e.u += e.vu * step * 1.4;
      const inside = Math.abs(e.z) < GATE;
      const free = e.rank < on;
      let z = e.z + (e.vz * 1.2 + (free ? (inside ? 8 : 4) * on : 0)) * step;
      if (!free && Math.abs(z) < GATE) {
        z = inside ? z + Math.sign(z || 1) * step * 8 : e.z;
        e.vz = Math.abs(e.vz) * Math.sign(z);
      }
      if (z > REACH) z = free ? -REACH + r2() * 0.4 : REACH - 0.02;
      if (z < -REACH) z = -REACH + 0.02;
      e.z = z;
      const edge = UNFOLDED / 2 - 0.06;
      e.u = clamp(e.u, -edge, edge);
      const channel = Math.abs(e.z) < GATE;
      const [x, yy] = surface(e.u, fold, 0.12 + e.deep * 0.05);
      spots.set([x, yy, e.z], i * 3);
      kinds[i] = channel ? 1 : 0;
    });
    shape.attributes.position.needsUpdate = shape.attributes.aKind.needsUpdate = true;
  };

  // The gate is see-through enough to watch the channel fill.
  metal.transparent = true;
  metal.opacity = 0.3;
  metal.depthWrite = false;
  gateWire.material = Object.assign(metal.clone(), { transparent: false, opacity: 1, depthWrite: true, color: metal.color, onBeforeCompile: metal.onBeforeCompile });

  const resize = () => (dots.uniforms.uPx.value = innerHeight * Math.min(devicePixelRatio, 2) * 1.74);
  addEventListener('resize', resize);
  resize();
  const outlines = () => {
    const around = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o, true);
    return { gate: around(gateWire), source: around(plugs[0]), drain: around(plugs[1]), silicon: around(body.mesh) };
  };
  return { scene, outlines, anchor: { at: new THREE.Vector3(), turn: new THREE.Quaternion(), scale: 1e-7 }, near: [2600, 700], pose };
}
