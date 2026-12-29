/** Things the diagrams are made of: cards with writing on them, tiles that each hold one byte or bit, and threads of light. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { dataColor, ends, glow, letterColor, mats, mix, onTheme, printed, SWEEP, sweep, TILE } from './look';
import { box, canvas, MONO, put, sheet, type V3 } from './kit';

export const CARD_INK = {
  base: ['#141e2d', '#f6e6c4'], r: ['#ff7d96', '#5c051a'], g: ['#e4edf8', '#20120a'], b: ['#b6c6da', '#2a1809'],
} as Record<'base' | 'r' | 'g' | 'b', [string, string]>;

/** A thin card. `draw` gets a canvas measured in the card's own units, with y pointing down from the top left corner. */
export class Card {
  readonly group = new THREE.Group();
  private texture: THREE.CanvasTexture;
  private face: THREE.Mesh;
  private body: THREE.Mesh;
  constructor(parent: THREE.Object3D, readonly w: number, readonly h: number, density: number, private draw: (c: CanvasRenderingContext2D) => void, unit = 1, ink = CARD_INK) {
    parent.add(this.group);
    this.texture = canvas(Math.round(w * density), Math.round(h * density), (c) => {
      c.setTransform(density * unit, 0, 0, density * unit, 0, 0);
      this.draw(c);
    });
    const m = printed(this.texture, ink, { rough: 0.85, lit: [0.55, 0] });
    this.body = box(this.group, mats.tile, [0, 0, -h * 0.012], [w, h, h * 0.02]);
    this.face = sheet(this.group, m, [0, 0, h * 0.0005], w, h);
  }
  remove(): void {
    this.group.removeFromParent();
    this.texture.dispose();
    (this.face.material as THREE.Material).dispose();
    this.face.geometry.dispose();
    this.body.geometry.dispose();
  }
  /** A point given in drawing units, in the space of the card's parent. */
  point(x: number, y: number): THREE.Vector3 {
    this.group.updateMatrix();
    return new THREE.Vector3(x - this.w / 2, this.h / 2 - y, this.h * 0.01).applyMatrix4(this.group.matrix);
  }
}

const COLUMNS = 16;
/** Every printable character, in ASCII order, then the marks for a byte with nothing to print. */
let glyphs: THREE.Texture | undefined;
const glyphSheet = () => (glyphs ??= canvas(1024, 1024, (c) => {
  c.fillStyle = '#f00';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `500 46px ${MONO}`;
  for (let i = 33; i < 127; i++) c.fillText(String.fromCharCode(i), ((i % COLUMNS) + 0.5) * 64, (Math.floor(i / COLUMNS) + 0.53) * 64);
  c.beginPath();
  c.arc(32, 32, 3.4, 0, 7);
  c.fill();
}));

/** Notes for what has just happened in the picture, in steps of the scale. The director collects them after every frame. */
export const struck: number[] = [];
/** Notes for moments of a scene, each given as the second and the step. Call the result with the time in every frame. */
export const chime = (...marks: [number, number][]) => {
  let last = 0;
  return (t: number): void => {
    for (const [at, step] of marks) if (last < at && t >= at) struck.push(step);
    last = t;
  };
};

type Tile = { at: V3; glyph: number; back?: number; flip?: number; tilt?: number; size?: number; lit?: number; letter?: number; fade?: number; /** Makes no sound, such as the digits of a clock. */ mute?: boolean };

/** Many small tiles with one character each. The back can carry a second character, so a tile can turn over. */
export class Tiles {
  readonly mesh: THREE.InstancedMesh;
  private glyph: THREE.InstancedBufferAttribute;
  private state: THREE.InstancedBufferAttribute;
  private d = new THREE.Object3D();
  /** For each tile, twice its character and 1 more while it is lit. */
  private on: Uint8Array;
  constructor(parent: THREE.Object3D, readonly count: number, private w: number, h: number) {
    this.on = new Uint8Array(count);
    const depth = Math.min(w, h) * 0.32;
    const g = new RoundedBoxGeometry(w, h, depth, 3, Math.min(w, h) * 0.13);
    this.glyph = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2);
    this.state = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    g.setAttribute('aGlyph', this.glyph);
    g.setAttribute('aState', this.state);
    const m = new THREE.MeshPhysicalMaterial({ specularIntensity: 0.25 });
    onTheme((t) => (m.roughness = mix(0.5, 0.6, t)));
    const u = {
      uSheet: { value: glyphSheet() }, uLetter: letterColor, uData: dataColor, uGlow: glow, uSize: { value: new THREE.Vector2(w, h) },
      uBodies: ends(TILE), uInks: ends(['#b9c8da', '#1a0d05']), uFades: ends(['#0b1017', '#d9c39b']), ...sweep,
    };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader
        .replace('void main() {', 'attribute vec2 aGlyph; attribute vec3 aState; varying vec2 vG; varying vec3 vS, vP; varying float vN;\nvoid main() { vG = aGlyph; vS = aState; vP = position; vN = normal.z;');
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', `uniform sampler2D uSheet; uniform vec3 uLetter, uData, uBodies[2], uInks[2], uFades[2]; uniform float uGlow; uniform vec2 uSize; varying vec2 vG; varying vec3 vS, vP; varying float vN; float mark; vec3 hue; ${SWEEP}
void main() { float uDay = swept(); vec3 uInk = mix(uInks[0], uInks[1], uDay), uFaded = mix(uFades[0], uFades[1], uDay);`)
        .replace('#include <map_fragment>', `
          vec2 p = vP.xy / uSize.y; if (vN < 0.) p.y = -p.y;
          float id = vN < 0. ? vG.y : vG.x;
          vec2 at = vec2(mod(id, 16.), floor(id / 16.));
          vec2 q = clamp(p * .82 + .5, 0., 1.);
          vec2 uv = vec2(at.x + q.x, 16. - at.y - 1. + q.y) / 16.;
          mark = texture2D(uSheet, uv).r * step(.4, abs(vN));
          hue = mix(uData, uLetter, vS.y);
          diffuseColor.rgb = mix(uBodies[0], uBodies[1], uDay);
          diffuseColor.rgb = mix(diffuseColor.rgb, uFaded, vS.z);
          diffuseColor.rgb = mix(diffuseColor.rgb, hue * mix(.16, .92, uDay), vS.x);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(uInk, vec3(1., .95, .86), smoothstep(.6, .85, vS.x) * vS.y * uDay), mark * (1. - vS.z * .2 * (1. - uDay)));`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += (1. - uDay) * (mark * mix(uInk * .5 * (1. - vS.z * .45), hue * uGlow * .9, vS.x) + hue * vS.x * .1);');
    };
    m.customProgramCacheKey = () => 'tiles';
    this.mesh = new THREE.InstancedMesh(g, m, count);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    parent.add(this.mesh);
  }
  set(i: number, t: Tile): void {
    const { d } = this;
    d.position.set(...t.at);
    d.rotation.set((t.flip ?? 0) * Math.PI + (t.tilt ?? 0), 0, 0);
    d.scale.setScalar(Math.max(1e-5, t.size ?? 1));
    d.updateMatrix();
    this.mesh.setMatrixAt(i, d.matrix);
    this.glyph.setXY(i, t.glyph, t.back ?? t.glyph);
    // A tile that lights up or changes its character is heard. Further to the right is higher.
    const on = !t.mute && (t.size ?? 1) > 0.9 ? Number((t.lit ?? 0) >= 0.5) + 2 * t.glyph : 0, was = this.on[i];
    if ((on & 1) > (was & 1) || was > 1 && on > 1 && on >> 1 !== was >> 1) struck.push(1 + (((Math.round(t.at[0] / this.w) % 10) + 10) % 10));
    this.on[i] = on;
    this.state.setXYZ(i, t.lit ?? 0, t.letter ?? 0, t.fade ?? 0);
  }
  done(): void {
    this.mesh.instanceMatrix.needsUpdate = this.glyph.needsUpdate = this.state.needsUpdate = true;
  }
}

/** Light running along a line. `reach` draws it from start to end; `flow` keeps pulses moving. */
export class Thread {
  readonly mesh: THREE.Mesh;
  private u;
  constructor(parent: THREE.Object3D, clock: { value: number }, private radius: number, color: 'letter' | 'data') {
    this.u = {
      uTime: clock, uReach: { value: 0 }, uColor: color === 'letter' ? letterColor : dataColor, uGlow: glow, uLength: { value: 1 }, uDay: { value: 0 },
    };
    onTheme((t) => (this.u.uDay.value = t));
    const m = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vUv; uniform float uTime, uReach, uGlow, uLength, uDay; uniform vec3 uColor;
        void main(){
          if (vUv.x > uReach) discard;
          float s = fract(vUv.x * uLength - uTime * .55);
          float pulse = smoothstep(.72, .97, s) * smoothstep(1., .985, s);
          float head = smoothstep(uReach - .06, uReach, vUv.x) * step(uReach, .999);
          gl_FragColor = vec4(uColor * (mix(.42, .8, uDay) + (pulse + head) * uGlow), 1.);
        }`,
    });
    this.mesh = put(parent, new THREE.Mesh(new THREE.BufferGeometry(), m));
    this.mesh.visible = false;
  }
  route(points: THREE.Vector3[], pulsesPerUnit: number, radius = this.radius): void {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    this.mesh.geometry.dispose();
    this.mesh.geometry = new THREE.TubeGeometry(curve, points.length * 24, radius, 8);
    this.u.uLength.value = curve.getLength() * pulsesPerUnit;
  }
  reach(v: number): void {
    this.u.uReach.value = v;
    this.mesh.visible = v > 0;
  }
}

