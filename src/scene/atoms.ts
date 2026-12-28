/**
 * Inside the silicon, just under the gate. Units are nanometres, and the crystal is drawn to scale: a unit cell is 0.543 nm, and every atom
 * is joined to four neighbours. The electrons are not: they are drawn as dots, and far more of them than there would be.
 */
import * as THREE from 'three';
import { dataColor, glow, letterColor, onTheme, theme } from './look';
import { box, clamp, copies, put, seeded, type Spot } from './kit';
import { fitDots, paint, smallWorld } from './small';
import { conduction, SUPPLY } from '../model/logic';
import type { Exhibit } from './exhibit';
import type { Site } from './more';

const CELL = 0.543, NX = 11, NY = 5, NZ = 11, BALL = 0.058;
/** Half the size of the block, and how deep it goes. */
const X = (NX * CELL) / 2, Z = (NZ * CELL) / 2, DEEP = NY * CELL, CUT = 2.4;
const COUNT = 90, HOME = 8;

export type Atoms = Exhibit & { volts: number };

export function buildAtoms({ anchor, clock }: Site): Atoms {
  const scene = smallWorld({
    low: ['#1b3454', '#f0d6a6'], high: ['#070d18', '#cda267'], fog: [14, 60], reach: 7,
    night: { at: [6, 11, 5], color: '#a9c6ff', power: 1.9 }, day: { at: [-9, 9, 7], color: '#ffd9a4', power: 4.2 },
  });
  const root = put(scene, new THREE.Group());

  // --- The crystal
  const atom = paint('#8fa9c8', '#8b9a6d', 0.28, 0.05, { clearcoat: 0.8, clearcoatRoughness: 0.2 }), bond = paint('#4a617f', '#c9b48a', 0.5, 0.05);
  const corners = [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]], atoms: Spot[] = [], bonds: Spot[] = [];
  const inside = (x: number, y: number, z: number) => Math.abs(x) <= X + 0.01 && Math.abs(z) <= Z + 0.01 && y <= 0.01 && y >= -DEEP - 0.01;
  const turn = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= NX; i++) for (let k = 0; k <= NY; k++) for (let l = 0; l <= NZ; l++) for (const [a, b, c] of corners) {
    const x = (i + a) * CELL - X, y = -(k + b) * CELL, z = (l + c) * CELL - Z;
    if (inside(x, y, z)) atoms.push({ at: [x, y, z] });
    // The second atom of each pair sits a quarter of a cell along the diagonal, and holds four of the first kind.
    const p = new THREE.Vector3(x + CELL / 4, y - CELL / 4, z + CELL / 4);
    if (!inside(p.x, p.y, p.z)) continue;
    atoms.push({ at: [p.x, p.y, p.z] });
    for (const [s, t, u] of [[-1, 1, -1], [-1, -1, 1], [1, 1, 1], [1, -1, -1]]) {
      const way = new THREE.Vector3(s, t, u).multiplyScalar(CELL / 4), end = p.clone().add(way);
      if (!inside(end.x, end.y, end.z)) continue;
      turn.setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, way.clone().normalize()));
      const mid = p.clone().addScaledVector(way, 0.5);
      bonds.push({ at: [mid.x, mid.y, mid.z], size: [1, way.length(), 1], turn: [turn.x, turn.y, turn.z] });
    }
  }
  // The camera only comes near the top and two of the sides. Deeper in, a rougher ball looks the same.
  const deep = ({ at: [x, y, z] }: Spot) => Math.min(X - x, Z - z, -y) > 0.4;
  copies(root, new THREE.IcosahedronGeometry(BALL, 2), atom, atoms.filter((a) => !deep(a)));
  copies(root, new THREE.IcosahedronGeometry(BALL, 1), atom, atoms.filter(deep));
  copies(root, new THREE.CylinderGeometry(0.016, 0.016, 1, 6, 1, true), bond, bonds).castShadow = false;

  // --- The insulator and the gate above it, cut away at the corner nearest to us
  const glass = paint('#d8ecff', '#fff3d8', 0.06, 0, { transparent: true, opacity: 0.4, depthWrite: false });
  const metal = paint('#8c9bb0', '#b9a98c', 0.32, 0.85), hot = new THREE.Color();
  box(root, glass, [-CUT / 2, 0.6, -CUT / 2], [2 * X - CUT, 1, 2 * Z - CUT]).renderOrder = 4;
  box(root, metal, [-CUT / 2, 1.6, -CUT / 2], [2 * X - CUT, 0.96, 2 * Z - CUT], 0.06);

  // --- The field: lines from the gate into the silicon
  const pull = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), lines: Spot[] = [];
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) lines.push({ at: [-X + 0.35 + i * 0.72, 0.2, -Z + 0.35 + k * 0.72], size: [1, 1.8, 1] });
  const field = copies(root, new THREE.CylinderGeometry(0.009, 0.009, 1, 6, 1, true), pull, lines);
  field.castShadow = field.receiveShadow = false;
  field.renderOrder = 5;

  // --- The electrons
  const shape = new THREE.BufferGeometry(), spots = new Float32Array(COUNT * 3);
  shape.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  const dots = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uColor: dataColor, uGlow: glow, uPx: { value: 1 }, uDay: { value: 0 } },
    vertexShader: `uniform float uPx; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uPx * .36 / -v.z, 2., 90.); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uGlow, uDay; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
      float core = smoothstep(mix(.34, .5, uDay), mix(.2, .4, uDay), d), halo = pow(1. - d, 2.2);
      gl_FragColor = vec4(uColor * mix(uGlow * (core * 1.1 + .5), 1. + core * .7, uDay), max(core, halo * .55)); }`,
  });
  onTheme((t) => (dots.uniforms.uDay.value = t));
  const cloud = put(root, new THREE.Points(shape, dots));
  cloud.frustumCulled = false;
  cloud.renderOrder = 6;
  fitDots(dots.uniforms.uPx as { value: number });
  const rand = seeded(31);
  // The first few live at the end that is rich in electrons, the source. The rest come only when the gate calls.
  const list = Array.from({ length: COUNT }, (_, i) => ({ x: (rand() - 0.5) * 2 * X * 0.94, y: -0.1 - rand() * 1.6, z: -Z + 0.1 + rand() * 0.7, vx: 0, vy: 0, vz: 0, rank: Math.max(0, (i - HOME) / (COUNT - HOME)) }));
  let last = clock.value;

  // Nothing that casts a shadow moves, so the shadows are only drawn again on arrival and when the light changes.
  const { shadow } = scene.getObjectByProperty('isDirectionalLight', true) as THREE.DirectionalLight;
  shadow.autoUpdate = false;
  let shaded = -1;

  const self: Atoms = {
    id: 'atoms', root, volts: 0, moves: { door: 1, cooler: 1, lid: 1, turn: 1, rise: 1 }, span: 7,
    world: { scene, anchor: { ...anchor, scale: 1e-8 }, near: [110, 45], within: 'switch' },
    shot: (wide) => ({ world: 'atoms', at: new THREE.Vector3(0, -0.45, 0), yaw: 0.72, pitch: 0.24, w: wide ? 6.4 : 5.6, h: wide ? 5.4 : 5.9, aperture: 0.5 }),
    pose(show) {
      root.visible = true;
      const step = Math.min(0.04, Math.abs(clock.value - last));
      last = clock.value;
      if (!show) return void (shaded = -1);
      if (shaded !== theme.t) shadow.needsUpdate = true;
      shaded = theme.t;
      const on = conduction(self.volts), level = clamp(self.volts / SUPPLY);
      hot.copy(letterColor.value).multiplyScalar(level * glow.value * 0.05);
      metal.emissive.copy(hot);
      pull.color.copy(letterColor.value).multiplyScalar(glow.value * 0.8);
      pull.opacity = 0.75 * level;
      list.forEach((e, i) => {
        const home = i < HOME, called = e.rank <= on || home && on > 0.02;
        for (const k of ['vx', 'vy', 'vz'] as const) e[k] += (Math.random() - 0.5) * 110 * step - e[k] * 5 * step;
        // Called, they are drawn up against the surface and carried along it. Otherwise they stay by the source.
        e.x = clamp(e.x + e.vx * step, -X * 0.95, X * 0.95);
        e.y = clamp(e.y + (e.vy + (called ? (-0.16 - e.y) * 5 * level : 0)) * step, -DEEP * 0.75, -0.06);
        e.z += (e.vz * 0.8 + (called ? 2.4 * on : home && e.z < -Z + 0.8 ? 0 : -3)) * step;
        if (e.z > Z) e.z = -Z;
        if (e.z < -Z) e.z = -Z + 0.02;
        // Those that have gone back into the source are out of sight.
        spots.set([e.x, called || home || e.z > -Z + 0.03 ? e.y : -1e3, e.z], i * 3);
      });
      shape.attributes.position.needsUpdate = true;
    },
    labels(t) {
      const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
      return t < 0.4 ? [] : [
        { id: 'gate', text: 'The gate', at: v(X - CUT - 0.3, 1.7, Z - CUT), part: [] }, { id: 'insulator', text: 'Insulator', at: v(X - CUT, 0.6, 0), part: [] },
        { id: 'silicon', text: 'Silicon atoms', at: v(X, -DEEP * 0.45, -Z * 0.2), part: [] }, { id: 'electrons', text: self.volts > 0.35 ? 'A path of electrons' : 'Electrons', at: v(X * 0.3, -0.12, self.volts > 0.35 ? Z * 0.7 : -Z + 0.3), part: [] },
      ];
    },
  };
  return self;
}
