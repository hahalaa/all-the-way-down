/**
 * Inside a memory chip: a forest of tiny capacitors, each above its own transistor. Units are 10 nm across.
 * Real capacitors can be more than 20 times taller than they are wide; these are drawn shorter so they fit in view.
 */
import * as THREE from 'three';
import { dataColor, glow, letterColor, mix, onTheme, uniformPair } from './look';
import { box, copies, put, ramp, rod, seeded, unitBox, type Spot } from './kit';
import { Tiles } from './paper';
import { paint, smallWorld } from './small';
import type { World } from './stage';
import type { Journey } from '../model/app';

const PITCH = 4.2, TALL = 13, R = 1.35;

export function buildCells(): World & { prepare(j: Journey): void; pose(t: number): void } {
  const scene = smallWorld({
    low: ['#1d3557', '#f0d3a0'], high: ['#070d18', '#cfa368'], fog: [60, 420], reach: 46,
    night: { at: [30, 60, 24], color: '#9cbcff', power: 1.5 }, day: { at: [-62, 38, 46], color: '#ffd49a', power: 4.6 },
  });
  const METAL = ['#a35c35', '#c27a45'] as const, rowMetal = paint(...METAL, 0.3, 1), silicon = paint('#22364f', '#a9b48c', 0.35, 0.1);
  const post = paint('#33475f', '#ead2a4', 0.32, 0.25), glass = paint('#a9c8ea', '#fff6e2', 0.05, 0, { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const cap = paint('#8497ae', '#c99a5e', 0.3, 0.9);

  box(scene, silicon, [0, -2.2, -150], [900, 2, 520]);
  // Row wires run across, column wires run away from us.
  const wires: Spot[] = [], columns: Spot[] = [];
  for (let r = 0; r < 46; r++) wires.push({ at: [0, -0.4, -r * PITCH * 0.87], size: [600, 1.3, 1.5] });
  for (let c = -62; c <= 62; c++) columns.push({ at: [c * PITCH, -1.15, -120], size: [0.9, 0.7, 250] });
  copies(scene, unitBox, rowMetal, wires.slice(1));
  copies(scene, unitBox, cap, columns);

  // The forest. Some are charged and some are not; which ones is made up, because it is other programs' data.
  const rand = seeded(19);
  const posts: Spot[] = [], full: Spot[] = [];
  for (let r = 1; r < 46; r++) for (let c = -62; c <= 62; c++) {
    const x = c * PITCH + (r % 2) * PITCH * 0.5, z = -r * PITCH * 0.87;
    posts.push({ at: [x, 0.4 + TALL / 2, z] });
    if (rand() > 0.5) full.push({ at: [x, 0.42 + TALL, z] });
  }
  copies(scene, new THREE.CylinderGeometry(R, R * 0.9, TALL, 18), post, posts);
  copies(scene, new THREE.CylinderGeometry(R * 1.02, R * 1.02, 0.5, 18), cap, posts.map((p) => ({ at: [p.at[0], 0.4 + TALL, p.at[2]] })));
  const ember = new THREE.MeshBasicMaterial();
  onTheme((t) => ember.color.copy(dataColor.value).multiplyScalar(mix(0.75, 1.05, t)));
  const embers = copies(scene, new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.5, 18), ember, full.map((p) => ({ at: [p.at[0], 0.52 + TALL, p.at[2]] })));
  embers.castShadow = false;

  // The eight cells that hold the letter, cut open. In a real chip they sit in separate blocks along the same row.
  const front = put(scene, new THREE.Group(), [0, 0, 0]);
  const rowOn = rowMetal.clone();
  const hot = uniformPair(...METAL);
  box(front, rowOn, [0, -0.4, 0], [600, 1.3, 1.5]);
  const charge = new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1 });
  onTheme((t) => {
    charge.color.copy(letterColor.value);
    charge.emissive.copy(letterColor.value).multiplyScalar(mix(1.5, 0.35, t));
  });
  const cells = Array.from({ length: 8 }, (_, i) => {
    const g = put(front, new THREE.Group(), [(i - 3.5) * PITCH, 0, 0]);
    const shell = rod(g, glass, [0, 0.4 + TALL / 2, 0], R * 1.12, TALL, undefined, 40);
    shell.renderOrder = 4;
    rod(g, cap, [0, 0.4, 0], R * 1.2, 0.5, undefined, 40);
    rod(g, cap, [0, 0.4 + TALL, 0], R * 1.2, 0.35, undefined, 40);
    const fill = rod(g, charge, [0, 0, 0], R * 0.86, 1, undefined, 32);
    // The transistor underneath: a gate on the row wire and a contact to the column wire.
    box(g, cap, [0, -0.9, 1.1], [1.1, 1.4, 0.7], 0.08);
    return { g, fill, bit: 0 };
  });
  const tiles = new Tiles(front, 9, 2.7, 3.1);
  let letter = 65;

  return {
    scene, anchor: { at: new THREE.Vector3(), turn: new THREE.Quaternion(), scale: 1e-7 }, near: [1700, 480],
    prepare(j) {
      letter = j.after;
      cells.forEach((c, i) => (c.bit = (j.after >> (7 - i)) & 1));
    },
    pose(t) {
      // Written once, then slowly leaking, then topped up again. Refresh happens many times a second in life.
      const write = ramp(t, 1.6, 3.2);
      const beat = Math.max(0, t - 5) % 7, leak = t < 5 ? 0 : beat < 6 ? (beat / 6) * 0.3 : 0.3 * (1 - ramp(beat, 6, 6.6));
      const row = Math.max(ramp(t, 0.8, 1.4) * (1 - ramp(t, 3.6, 4.4)), t > 5 ? ramp(beat, 5.6, 6) * (1 - ramp(beat, 6.6, 7)) : 0);
      rowOn.color.copy(hot.value).lerp(letterColor.value, row * 0.8);
      rowOn.emissive.copy(letterColor.value).multiplyScalar(row * glow.value * 0.35);
      cells.forEach((c, i) => {
        const level = Math.max(0.02, c.bit ? write * (0.94 - leak) : 0.02);
        c.fill.scale.y = level * (TALL - 0.6);
        c.fill.position.y = 0.7 + (level * (TALL - 0.6)) / 2;
        c.fill.visible = c.bit === 1;
        const show = ramp(t, 0.3 + i * 0.08, 1 + i * 0.08);
        tiles.set(i, { at: [(i - 3.5) * PITCH, 0.6, 3.4], glyph: 48 + c.bit, lit: c.bit * write, letter: 1, size: show });
      });
      tiles.set(8, { at: [0, TALL + 5.2, 0.6], glyph: letter, lit: 1, letter: 1, size: ramp(t, 3, 3.8) * 1.35 });
      tiles.done();
    },
  };
}
