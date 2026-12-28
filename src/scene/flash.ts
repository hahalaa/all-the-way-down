/**
 * Inside a flash chip, cut open through a row of its channels. Units are 10 nm. Layers of metal lie on top of each other, and a channel
 * runs down through all of them. Where a channel crosses a layer is one cell: a ring of insulator that can hold electrons.
 */
import * as THREE from 'three';
import { dataColor, glow, letterColor, mix, onTheme } from './look';
import { bake, box, mesh, put, ramp, seeded, type V3 } from './kit';
import { chime } from './paper';
import { fitDots, paint, smallWorld } from './small';
import type { Exhibit } from './exhibit';
import type { Site } from './more';

const LAYERS = 7, PITCH = 4.6, METAL = 2.9, GAP = 15, WIDE = 34, DEEP = 40, HIGH = LAYERS * PITCH;
/** The rings of a channel from the middle out: a glass core, the silicon that carries the current, a thin insulator, the one that traps, and the last insulator. */
const RINGS = [2, 3.1, 3.6, 4.5, 5] as const;
const HOLES = [-1, 0, 1], EACH = 46, CHOSEN = { hole: 1, layer: 4 };
const heightOf = (layer: number) => (layer + 0.5) * PITCH - HIGH / 2;

export function buildFlash({ inside, clock }: Site): Exhibit {
  const scene = smallWorld({
    low: ['#1c2f52', '#efd3a2'], high: ['#070c18', '#cba066'], fog: [110, 520], reach: 60,
    night: { at: [50, 90, 70], color: '#a3c0ff', power: 1.9 }, day: { at: [-80, 80, 60], color: '#ffd8a2', power: 4.3 },
  });
  const root = put(scene, new THREE.Group()), statics = put(root, new THREE.Group());

  // --- The layers: a sheet of metal with round holes, and half holes along the cut
  const plate = new THREE.Shape(), R = RINGS[4];
  plate.moveTo(-WIDE, DEEP);
  plate.lineTo(-WIDE, 0);
  for (const h of HOLES) {
    plate.lineTo(h * GAP - R, 0);
    plate.absarc(h * GAP, 0, R, Math.PI, 0, true);
  }
  plate.lineTo(WIDE, 0);
  plate.lineTo(WIDE, DEEP);
  const behind: [number, number][] = [];
  for (let row = 1; row <= 2; row++) for (let i = -2; i <= 2; i++) {
    const x = (i + (row % 2) / 2) * GAP, z = row * GAP * 0.866;
    if (Math.abs(x) > WIDE - R - 1) continue;
    behind.push([x, z]);
    plate.holes.push(new THREE.Path().absarc(x, z, R, 0, Math.PI * 2, true));
  }
  const slab = new THREE.ExtrudeGeometry(plate, { depth: METAL, bevelEnabled: false, curveSegments: 40 }), filler = new THREE.ExtrudeGeometry(plate, { depth: PITCH - METAL, bevelEnabled: false, curveSegments: 40 });
  const metal = paint('#8a97ab', '#a9977a', 0.35, 0.85), glass = paint('#22354f', '#d9c39a', 0.55, 0.05), picked = metal.clone();
  onTheme(() => picked.color.copy(metal.color));
  // A shape is drawn flat, facing us. Laid down, its depth points up and its cut edge faces us.
  const lay = (g: THREE.BufferGeometry, m: THREE.Material, y: number, parent: THREE.Object3D = statics) => mesh(parent, g, m, [0, y, 0], [-Math.PI / 2, 0, 0]);
  for (let k = 0; k < LAYERS; k++) {
    lay(slab, k === CHOSEN.layer ? picked : metal, heightOf(k) - METAL / 2, k === CHOSEN.layer ? root : statics);
    lay(filler, glass, heightOf(k) + METAL / 2);
  }
  box(statics, paint('#182439', '#b79a6c', 0.6, 0.1), [0, -HIGH / 2 - 2.6, -DEEP / 2], [WIDE * 2, 4, DEEP]);

  // --- The channels
  const core = paint('#20304a', '#cdb68c', 0.5, 0.05), silicon = paint('#3f79b8', '#7f9150', 0.3, 0.2), thin = paint('#c7d8ec', '#fbeed0', 0.4, 0.05), trap = paint('#5b4f86', '#6b3f28', 0.4, 0.05);
  const ring = (from: number, to: number, half: boolean) => {
    const s = new THREE.Shape(), end = half ? Math.PI : Math.PI * 2;
    s.absarc(0, 0, to, 0, end, false);
    if (half) {
      if (from) s.absarc(0, 0, from, Math.PI, 0, true);
    } else if (from) s.holes.push(new THREE.Path().absarc(0, 0, from, 0, end, true));
    return new THREE.ExtrudeGeometry(s, { depth: HIGH + 1.2, bevelEnabled: false, curveSegments: 40 });
  };
  ([core, silicon, thin, trap, thin] as THREE.Material[]).forEach((m, i) => {
    const from = i ? RINGS[i - 1] : 0, half = ring(from, RINGS[i], true), whole = ring(from, RINGS[i], false);
    for (const h of HOLES) lay(half, m, -HIGH / 2 - 0.6).position.x = h * GAP;
    for (const [x, z] of behind) lay(whole, m, -HIGH / 2 - 0.6).position.set(x, -HIGH / 2 - 0.6, -z);
  });
  bake(statics);

  // --- The electrons. Those of the chosen cell start in its channel; the others show what was written before.
  const rand = seeded(17), dots: { from: V3; to: V3; start: number }[] = [];
  HOLES.forEach((h, hole) => {
    for (let layer = 0; layer < LAYERS; layer++) {
      const own = hole === CHOSEN.hole && layer === CHOSEN.layer;
      if (!own && rand() > 0.5) continue;
      for (let i = 0; i < EACH; i++) {
        // On both sides of the cut, just in front of it, where they can be seen.
        const side = i % 2 ? 1 : -1, r = mix(RINGS[2] + 0.12, RINGS[3] - 0.12, rand()), y = heightOf(layer) + (rand() - 0.5) * METAL * 0.95;
        const to: V3 = [h * GAP + side * r, y, 0.12], from: V3 = [h * GAP + side * mix(RINGS[0] + 0.1, RINGS[1] - 0.1, rand()), y + (rand() - 0.5) * 2, 0.12];
        dots.push({ from: own ? from : to, to, start: own ? 2 + rand() * 1.6 : 0 });
      }
    }
  });
  const shape = new THREE.BufferGeometry(), spots = new Float32Array(dots.length * 3);
  shape.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  const look = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uColor: dataColor, uGlow: glow, uPx: { value: 1 }, uDay: { value: 0 } },
    vertexShader: 'uniform float uPx; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uPx * .26 / -v.z, 2., 40.); }',
    fragmentShader: `uniform vec3 uColor; uniform float uGlow, uDay; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
      gl_FragColor = vec4(uColor * mix(uGlow * .8, 1.15, uDay), smoothstep(1., mix(.35, .75, uDay), d)); }`,
  });
  onTheme((t) => (look.uniforms.uDay.value = t));
  fitDots(look.uniforms.uPx as { value: number });
  put(root, new THREE.Points(shape, look)).frustumCulled = false;

  const at = new THREE.Vector3(0.74, 0.265, 0.047), turn = new THREE.Quaternion();
  inside.updateWorldMatrix(true, false);
  inside.localToWorld(at);
  inside.getWorldQuaternion(turn).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
  const sound = chime([1.6, 2], [2.3, 6], [2.7, 7], [3.1, 8], [4.8, 3]);
  return {
    id: 'flash', root, moves: { door: 1, cooler: 1 }, span: 6.5,
    world: { scene, anchor: { at, turn, scale: 1e-7 }, near: [1700, 520] },
    shot: (wide) => ({ world: 'flash', at: new THREE.Vector3(0, 0.5, 0), yaw: 0.42, pitch: 0.42, w: wide ? 52 : 40, h: wide ? 42 : 40, aperture: 0.5 }),
    pose(show, t) {
      root.visible = true;
      if (!show) return;
      sound(t);
      // The layer pulls with a high voltage, and the electrons go through the thin insulator. When it stops, they are shut in.
      const pull = ramp(t, 1.2, 2) - ramp(t, 4.2, 4.8);
      picked.emissive.copy(letterColor.value).multiplyScalar(pull * mix(glow.value * 0.16, 0.5, look.uniforms.uDay.value as number));
      dots.forEach(({ from, to, start }, i) => {
        const k = start ? ramp(t, start, start + 0.35) : 1, shake = 0.05;
        spots[i * 3] = mix(from[0], to[0], k) + Math.sin(clock.value * 5 + i * 1.7) * shake;
        spots[i * 3 + 1] = mix(from[1], to[1], k) + Math.cos(clock.value * 4 + i * 2.3) * shake;
        spots[i * 3 + 2] = to[2];
      });
      shape.attributes.position.needsUpdate = true;
    },
  };
}
