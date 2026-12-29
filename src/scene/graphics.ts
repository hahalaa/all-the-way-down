/**
 * The graphics card out of its slot and with its cooler off. Its chip has 84 groups of 128 small cores, and each group works on one tile
 * of the picture at a time. The finished tiles collect in the memory chips around it. A typical layout; it copies no product.
 */
import * as THREE from 'three';
import { dataColor, glow, letterColor, mats, onTheme, printed, uniformPair } from './look';
import { bake, box, canvas, clamp, copies, corners, GREEN, put, ramp, rod, seeded, sheet, unitBox, type Spot, type V3 } from './kit';
import { Card, chime, Thread } from './paper';
import { CARD } from './computer';
import { drawNotes, SCREEN } from './room';
import type { Exhibit } from './exhibit';
import type { Site } from './more';

const DIE = { w: 0.3, h: 0.25 }, ACROSS = 12, DOWN = 7, GROUPS = ACROSS * DOWN;
/** The picture in tiles, and the seconds that one tile takes. */
const TW = 32, TH = 18, ROUND = 0.62, FROM = 1.2, ROUNDS = Math.ceil((TW * TH) / GROUPS);
const PANEL = { w: 0.62, y: 0.42 };
const MEMORY: V3[] = [[-0.36, 0.15, 0], [-0.36, 0, 0], [-0.36, -0.15, 0], [0.36, 0.15, 0], [0.36, 0, 0], [0.36, -0.15, 0], [-0.1, -0.34, 0], [0.1, -0.34, 0]];

export function buildGraphics({ inside, card: whole, clock }: Site): Exhibit {
  const root = put(inside, new THREE.Group()), card = put(root, new THREE.Group()), rand = seeded(41);

  // --- The board: contacts along the bottom, the monitor's sockets on the left, its own power supply on the right
  const board = put(card, new THREE.Group());
  box(board, mats.substrate, [0.27, 0, -0.012], [2.75, 1.25, 0.016]);
  // Printed: bundles of traces from the chip to everything else, and holes that lead to the layers below.
  const print = printed(canvas(2200, 1000, (c) => {
    c.setTransform(800, 0, 0, -800, 884, 500);
    c.lineWidth = 0.0035;
    c.strokeStyle = 'rgba(255,0,0,.8)';
    const run = (x: number, y: number, dx: number, dy: number, bend: number) => {
      for (let i = 0; i < 9; i++) {
        const o = i * 0.0095;
        c.beginPath();
        c.moveTo(x + (dx ? 0 : o), y + (dx ? o : 0));
        c.lineTo(x + dx * bend + (dx ? 0 : o), y + dy * bend + (dx ? o : 0));
        c.lineTo(x + dx * (bend + 0.16) + (dx ? 0 : o + 0.1), y + dy * (bend + 0.16) + (dx ? o - 0.1 : 0));
        c.lineTo(x + dx + (dx ? 0 : o + 0.1), y + dy + (dx ? o - 0.1 : 0));
        c.stroke();
      }
    };
    for (let i = 0; i < 5; i++) {
      run(0.44, 0.42 - i * 0.2, 0.9, 0, 0.3 + rand() * 0.2);
      run(-0.44, 0.44 - i * 0.2, -0.6, 0, 0.1 + rand() * 0.15);
      run(-0.42 + i * 0.17, 0.27, 0, 0.35, 0.05 + rand() * 0.1);
      run(-0.76 + i * 0.17, -0.6, 0, 0.32, 0.02 + rand() * 0.05);
    }
    c.fillStyle = GREEN;
    for (let i = 0; i < 700; i++) c.fillRect(-1.08 + rand() * 2.7, -0.6 + rand() * 1.2, 0.006, 0.006);
  }), { base: ['#0c1a1c', '#66794f'], r: ['#7d4a2c', '#8c9b6c'], g: ['#b98a45', '#d9b060'], b: ['#fff', '#fff'] }, { metalG: 1, metalR: 0.5, rough: 0.5 });
  sheet(board, print, [0.27, 0, -0.0035], 2.75, 1.25);
  box(board, mats.steel, [-1.12, 0.02, 0.1], [0.02, 1.2, 0.42]);
  for (const y of [-0.42, -0.16, 0.1]) {
    // A metal shell that comes out through the bracket, and the dark opening for the plug.
    box(board, mats.aluminium, [-1.07, y, 0.045], [0.16, 0.19, 0.075], 0.008);
    box(board, mats.plastic, [-1.149, y, 0.045], [0.004, 0.155, 0.045], 0.001);
  }
  copies(board, unitBox, mats.gold, Array.from({ length: 82 }, (_, i): Spot => ({ at: [-0.79 + i * 0.0104, -0.6, -0.003], size: [0.007, 0.045, 0.004] })));
  const coils: Spot[] = [], small: Spot[] = [];
  for (let i = 0; i < 9; i++) coils.push({ at: [0.72, 0.48 - i * 0.115, 0.03], size: [0.09, 0.09, 0.06] });
  for (let i = 0; i < 9; i++) coils.push({ at: [-0.62, 0.48 - i * 0.115, 0.024], size: [0.07, 0.07, 0.048] });
  copies(board, unitBox, mats.inductor, coils);
  copies(board, unitBox, mats.epoxy, coils.map(({ at: [x, y] }) => ({ at: [x + Math.sign(x) * 0.1, y, 0.004], size: [0.06, 0.055, 0.01] })));
  for (let i = 0; i < 10; i++) rod(board, mats.aluminium, [0.98, 0.5 - i * 0.105, 0.035], 0.033, 0.07, [Math.PI / 2, 0, 0], 20);
  for (let i = 0; i < 260; i++) {
    const x = -0.95 + rand() * 2.45, y = -0.52 + rand() * 1.08;
    if (Math.abs(x) < 0.47 && Math.abs(y) < 0.44) continue;
    small.push({ at: [x, y, 0], size: rand() > 0.5 ? [0.016, 0.008, 0.008] : [0.008, 0.016, 0.008] });
  }
  for (let i = 0; i < 64; i++) {
    const a = i % 4, v = (Math.floor(i / 4) - 7.5) * 0.024;
    small.push({ at: a < 2 ? [(a ? 1 : -1) * 0.228, v, 0.014] : [v, (a === 2 ? 1 : -1) * 0.228, 0.014], size: a < 2 ? [0.018, 0.01, 0.01] : [0.01, 0.018, 0.01] });
  }
  copies(board, unitBox, mats.ceramicPart, small);
  box(board, mats.plastic, [1.35, 0.6, 0.04], [0.24, 0.1, 0.09], 0.008);
  box(board, mats.substrate, [0, 0, 0.004], [0.5, 0.5, 0.016], 0.004);
  for (const [x, y] of MEMORY) box(board, mats.epoxy, [x, y, 0.008], [0.12, 0.14 * (Math.abs(x) > 0.3 ? 0.92 : 1), 0.02], 0.004);
  bake(board);

  // --- The traces between the chip and its memory, side by side
  const trace = new THREE.MeshBasicMaterial(), runs: Spot[] = [], off = uniformPair('#6b4630', '#b88a58');
  for (const [x, y] of MEMORY) for (let i = -4; i <= 4; i++)
    runs.push(Math.abs(x) > 0.3 ? { at: [Math.sign(x) * 0.27, y + i * 0.0125, -0.001], size: [0.07, 0.004, 0.004] } : { at: [x + i * 0.0125, -0.257, -0.001], size: [0.004, 0.03, 0.004] });
  const traces = copies(card, unitBox, trace, runs);
  traces.castShadow = false;
  // The way out to the monitor.
  const out = new Thread(card, clock, 0.005, 'data');
  out.route(([[-0.43, -0.04, 0.01], [-0.52, -0.1, 0.02], [-0.8, -0.14, 0.02], [-0.97, -0.16, 0.05]] as V3[]).map((p) => new THREE.Vector3(...p)), 9);

  // --- The chip: groups of small cores, and every core in them
  const chip = put(card, new THREE.Group(), [0, 0, 0.018]);
  box(chip, mats.silicon, [0, 0, 0], [DIE.w + 0.016, DIE.h + 0.016, 0.012], 0.001);
  const gw = DIE.w / ACROSS, gh = DIE.h / DOWN, bases: Spot[] = [], cores: Spot[] = [];
  for (let i = 0; i < GROUPS; i++) {
    const x = ((i % ACROSS) + 0.5) * gw - DIE.w / 2, y = DIE.h / 2 - (Math.floor(i / ACROSS) + 0.5) * gh;
    bases.push({ at: [x, y, 0.009], size: [gw * 0.88, gh * 0.9, 0.008] });
    for (let k = 0; k < 128; k++) cores.push({ at: [x + ((k % 8) - 3.5) * gw * 0.1, y + (Math.floor(k / 8) - 7.5) * gh * 0.052, 0.014], size: [gw * 0.066, gh * 0.034, 0.004] });
  }
  const base = new THREE.MeshPhysicalMaterial({ metalness: 0.6, roughness: 0.35 }), baseColor = uniformPair('#26354b', '#b59a72');
  onTheme(() => base.color.copy(baseColor.value));
  copies(chip, unitBox, base, bases);
  const core = new THREE.MeshBasicMaterial(), idle = uniformPair('#3f5878', '#8a6b45'), lamps = copies(chip, unitBox, core, cores);
  lamps.castShadow = false;
  /** How busy each group is. The shader works it out for each core from the time, so that 10,752 of them cost nothing to update. */
  const u = { uT: { value: 0 }, uShow: { value: 1 }, uIdle: idle, uData: dataColor, uLetter: letterColor, uGlow: glow };
  core.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vId;\nvoid main() { vId = float(gl_InstanceID);');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uT, uGlow; uniform vec3 uIdle, uData; varying float vId;\nvoid main() {')
      .replace('#include <color_fragment>', `float group = floor(vId / 128. + .001), k = mod(vId + .1, 128.), r = uT / ${ROUND.toFixed(2)} - fract(sin(group * 12.99) * 43758.5) * .35;
        float busy = step(0., r) * step(r, ${ROUNDS.toFixed(1)}), at = fract(r);
        // They all do the same step at the same time, so a group lights as one, in beats.
        float beat = busy * smoothstep(1., .55, fract(at * 5.)) * smoothstep(.98, .85, at);
        diffuseColor.rgb = mix(uIdle, uData * uGlow * .75, beat * (.75 + .25 * fract(sin(k) * 977.)));`);
  };

  // --- The picture, tile by tile
  const holder = put(root, new THREE.Group(), [0, PANEL.y, 0.16]), tall = (PANEL.w * TH) / TW;
  box(holder, mats.shellDark, [0, 0, -0.008], [PANEL.w + 0.02, tall + 0.02, 0.012], 0.004);
  const map = canvas(SCREEN.px / 2, SCREEN.py / 2, () => undefined), done = new THREE.DataTexture(new Uint8Array(TW * TH), TW, TH, THREE.RedFormat);
  done.needsUpdate = true;
  const picture = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uDone: { value: done }, uBase: uniformPair('#0a0f18', '#f0e0bf'), uText: uniformPair('#d5dfec', '#3a261a'), uBar: uniformPair('#26344a', '#c9a878'), uLetter: letterColor, uData: dataColor, uGlow: glow, uEmpty: uniformPair('#04070c', '#8d7654') },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D map, uDone; uniform vec3 uBase, uText, uBar, uLetter, uData, uEmpty; uniform float uGlow;
      void main(){
        vec2 p = vUv * vec2(${TW}., ${TH}.), f = fract(p); float d = texture2D(uDone, (floor(p) + .5) / vec2(${TW}., ${TH}.)).r;
        vec3 k = texture2D(map, vUv).rgb, c = mix(mix(mix(uBase, uBar, k.b), uText, k.g), uLetter, k.r);
        vec2 dot = floor(f * 8.); float order = (dot.x + (7. - dot.y) * 8. + .5) / 64.;
        float edge = step(.04, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)));
        vec3 working = mix(uEmpty * 1.6, mix(c, uData * uGlow * .6, .55), step(order, d));
        c = d <= 0. ? uEmpty * (.75 + .5 * edge) : d < .995 ? mix(uData * uGlow * .5, working, edge) : c;
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  put(holder, new THREE.Mesh(new THREE.PlaneGeometry(PANEL.w, tall), picture));
  const title = new Card(holder, PANEL.w + 0.02, 0.062, 1400, (c) => {
    c.fillStyle = '#0f0';
    c.font = '700 0.045px "Alegreya Sans", sans-serif';
    c.fillText('The picture in video memory', 0.016, 0.045);
  });
  title.group.position.set(0, tall / 2 + 0.042, -0.004);
  const beams = [0, 3].map((i) => {
    const t = new Thread(root, clock, 0.0024, 'data'), [x, y] = MEMORY[i], end = new THREE.Vector3((Math.sign(x) * PANEL.w) / 2.05, PANEL.y - tall / 2 + 0.02, 0.15);
    t.route([new THREE.Vector3(x, y + 0.05, 0.02), new THREE.Vector3(x, y + 0.08, 0.08), end.clone().add(new THREE.Vector3(0, -0.05, 0)), end], 14);
    return t;
  });

  const turned = (x: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, 0));
  const home = new THREE.Vector3(1.085, 1.188, 0.735), free = new THREE.Vector3(1.085, 1.188, 2.25), away = new THREE.Vector3(1.2, 1.9, 1.5), slot = turned(Math.PI / 2), facing = new THREE.Quaternion();
  // The whole card belongs to the computer. Its plate stays behind this board, and its cooler goes to the desk in front of the case, fans up.
  const { board: plain, cooler } = whole.userData as Record<string, THREE.Object3D>, rest = new THREE.Vector3(...CARD), desk = new THREE.Vector3(-0.3, -1.33, 4), over = turned(Math.PI);
  let last = -1;
  // Every core works at once, and each beat of theirs is one note.
  const sound = chime([0.3, 1], ...Array.from({ length: ROUNDS * 4 }, (_, i): [number, number] => [FROM + (i * ROUND) / 4, 3 + ((i * 3) % 7)]), [FROM + ROUNDS * ROUND + 0.3, 10]);
  const around = (x: number, y: number, w: number, h: number) => [corners(new THREE.Box3(new THREE.Vector3(x - w / 2, y - h / 2, 0), new THREE.Vector3(x + w / 2, y + h / 2, 0.04)), root)];
  return {
    id: 'graphics', root, moves: { door: 1, cooler: 1 }, span: FROM + ROUNDS * ROUND + 2.4,
    shot: (wide) => ({ world: 'desk', at: new THREE.Vector3(1.2, 1.9 + 0.105, 1.55), yaw: 0.13, pitch: 0.02, w: wide ? 1.0 : 0.86, h: wide ? 1.08 : 1.14, aperture: 0.9 }),
    prepare(j) {
      const c = (map.image as HTMLCanvasElement).getContext('2d')!;
      c.setTransform(0.5, 0, 0, 0.5, 0, 0);
      drawNotes(c, j.capital, false, true);
      map.needsUpdate = true;
      last = -1;
    },
    pose(show, t) {
      root.visible = show > 0;
      plain.visible = !root.visible;
      cooler.position.set(0, 0, 0);
      cooler.quaternion.identity();
      if (!root.visible) return;
      // Straight out of the slot, then up and round to face the visitor, while the cooler sinks away under it.
      const lifted = ramp(show, 0.3, 0.85), start = home.clone().lerp(free, ramp(show, 0, 0.45));
      root.position.lerpVectors(start, away, ramp(show, 0.35, 0.95));
      root.quaternion.slerpQuaternions(slot, facing, ramp(show, 0.4, 0.95));
      const turn = root.quaternion.clone().multiply(slot.clone().invert()), undo = turn.clone().invert(), shift = rest.clone().sub(home);
      whole.position.copy(shift).applyQuaternion(turn).add(root.position);
      whole.quaternion.copy(turn);
      cooler.position.copy(start).add(shift).lerp(desk, lifted).sub(whole.position).applyQuaternion(undo);
      cooler.quaternion.copy(undo).multiply(facing.clone().slerp(over, lifted));
      const rise = ramp(show, 0.85, 1), work = t - FROM;
      holder.scale.setScalar(Math.max(0.001, rise));
      beams.forEach((b) => b.reach(rise < 1 ? 0 : ramp(t, 0.3, FROM)));
      u.uT.value = work;
      sound(t);
      const busy = work > 0 && work < ROUNDS * ROUND ? 1 : 0;
      trace.color.copy(off.value).lerp(dataColor.value.clone().multiplyScalar(glow.value * 0.8), busy * (0.55 + 0.45 * Math.sin(work * 21)));
      out.reach(ramp(t, FROM + ROUNDS * ROUND + 0.3, FROM + ROUNDS * ROUND + 1.6));
      if (t === last) return;
      last = t;
      const data = done.image.data as Uint8Array;
      for (let i = 0; i < TW * TH; i++) {
        // Neighbouring tiles go to different groups, so the picture fills in all over at once.
        const n = (i * 131) % (TW * TH), r = work / ROUND - ((Math.sin((n % GROUPS) * 12.99) * 43758.5) % 1 + 1) % 1 * 0.35;
        data[i] = clamp(r - Math.floor(n / GROUPS)) * 255;
      }
      done.needsUpdate = true;
    },
    labels(t) {
      if (t < 0.4) return [];
      const spot = (x: number, y: number, z: number) => root.localToWorld(new THREE.Vector3(x, y, z));
      return [
        { id: 'graphics-chip', text: 'Graphics chip', at: spot(DIE.w / 2, -DIE.h * 0.3, 0.03), part: around(0, 0, DIE.w, DIE.h) },
        { id: 'core-group', text: 'A group of 128 small cores', at: spot(-DIE.w / 2 + gw / 2, -gh, 0.034), part: around(-DIE.w / 2 + gw / 2, -gh, gw, gh) },
        { id: 'video-memory', text: 'Video memory', at: spot(0.1, -0.34, 0.02), part: MEMORY.map(([x, y]) => around(x, y, 0.12, 0.14)[0]) },
      ];
    },
    uncovered: () => [corners(new THREE.Box3(new THREE.Vector3(-PANEL.w / 2, PANEL.y - tall / 2, 0.16), new THREE.Vector3(PANEL.w / 2, PANEL.y + tall / 2 + 0.075, 0.17)), root), ...around(0, 0, DIE.w, DIE.h)],
  };
}
