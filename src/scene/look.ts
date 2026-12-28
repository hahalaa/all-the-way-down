/** The two worlds. Every colour and surface in 3D is a pair, a night value and an afternoon value. The shared ones are here; a scene keeps those that only it uses. */
import * as THREE from 'three';

type Side = { c: string; r?: number; m?: number; e?: string; ei?: number; o?: number };
type Extra = THREE.MeshPhysicalMaterialParameters;

/** `t`: 0 is night, 1 is afternoon. `spring`: 0 is autumn, 1 is spring, which only shows by day. Materials glide between the two while the light changes. */
export const theme = { t: 0, spring: 0 };
const updates: ((t: number) => void)[] = [];
export const onTheme = (f: (t: number) => void): void => {
  updates.push(f);
  f(theme.t);
};
export function setThemeMix(t: number, spring = theme.spring): void {
  Object.assign(theme, { t, spring });
  for (const f of updates) f(t);
}
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

const A = new THREE.Color(), B = new THREE.Color();
/** Glide a colour between its two values. */
function pairColor(target: THREE.Color, night: string, day: string): void {
  onTheme((t) => target.copy(A.set(night)).lerp(B.set(day), t));
}
/** One shared value for each pair, so a surface can be made and thrown away without leaving a listener behind. */
const shared = new Map<string, { value: THREE.Color | number }>();
const once = <T extends THREE.Color | number>(key: string, make: () => { value: T }): { value: T } => {
  if (!shared.has(key)) shared.set(key, make());
  return shared.get(key) as { value: T };
};
export const uniformPair = (night: string, day: string): { value: THREE.Color } => once(`${night}/${day}`, () => {
  const u = { value: new THREE.Color() };
  pairColor(u.value, night, day);
  return u;
});
/**
 * Print changes from light on dark to dark on light. Fading both at once would pass through grey on grey, so the light sweeps across
 * the window instead, and only a narrow band is ever in between. `uWide` is the width of the picture in device pixels.
 */
export const sweep = { uSweep: { value: 0 }, uWide: { value: 1 } };
onTheme((t) => (sweep.uSweep.value = t));
export const SWEEP = `uniform float uSweep, uWide;
float swept(){ return smoothstep(0., 1., (uSweep * 1.12 - gl_FragCoord.x / uWide) / .12); }`;
/** A colour at night and in the afternoon, for a shader to choose between. */
export const ends = (pair: [string, string]): { value: THREE.Color[] } => ({ value: pair.map((c) => new THREE.Color(c)) });

function make(night: Side, day: Side, extra: Extra = {}): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial(extra);
  onTheme((t) => {
    m.color.copy(A.set(night.c)).lerp(B.set(day.c), t);
    m.roughness = mix(night.r ?? 0.6, day.r ?? 0.6, t);
    m.metalness = mix(night.m ?? 0, day.m ?? 0, t);
    m.emissive.copy(A.set(night.e ?? '#000')).multiplyScalar(night.ei ?? 1).lerp(B.set(day.e ?? '#000').multiplyScalar(day.ei ?? 1), t);
    if (night.o !== undefined) m.opacity = mix(night.o, day.o ?? 1, t);
  });
  return m;
}

/** The visitor's letter keeps one colour through the whole journey: madder, a red pigment made from a root. */
export const LETTER = { night: '#ff3d63', day: '#c4123f' };
/** Data and electricity: cold light at night, honey in the sun. */
const DATA = { night: '#8fc7ff', day: '#e08a12' };

export const letterColor = uniformPair(LETTER.night, LETTER.day);
export const dataColor = uniformPair(DATA.night, DATA.day);
/** How brightly signals shine. Daylight needs body colour more than glow. */
export const glow = { value: 1 };
onTheme((t) => (glow.value = mix(3.2, 1.35, t)));

// Almost no mirror: otherwise the panes show the hidden lamps that stand in for the light strip.
const glass: Extra = { transparent: true, depthWrite: false, side: THREE.DoubleSide, specularIntensity: 0.03 };

/** What the diagrams' tiles are made of, at night and in the afternoon. */
export const TILE: [string, string] = ['#18212d', '#ecd9b2'];

export const mats = {
  // Room
  wall: make({ c: '#27303f', r: 0.95 }, { c: '#c9b08a', r: 0.95 }),
  frame: make({ c: '#161a21', r: 0.6 }, { c: '#7a5233', r: 0.6 }),
  cloth: make({ c: '#1b222d', r: 1 }, { c: '#8a9a74', r: 1 }),
  ceramic: make({ c: '#2b3947', r: 0.25 }, { c: '#b9552d', r: 0.28 }, { clearcoat: 0.6, clearcoatRoughness: 0.2 }),
  coffee: make({ c: '#120a06', r: 0.2 }, { c: '#3a1c0b', r: 0.35 }),
  leaf: make({ c: '#16281f', r: 0.6 }, { c: '#7f8f4e', r: 0.6 }, { side: THREE.DoubleSide }),
  pageEdge: make({ c: '#4a4a48', r: 0.9 }, { c: '#ead9b6', r: 0.9 }),
  bookA: make({ c: '#3a1c22', r: 0.8 }, { c: '#a8492a', r: 0.8 }),
  bookB: make({ c: '#17303a', r: 0.8 }, { c: '#6f7f5a', r: 0.8 }),
  lampBody: make({ c: '#20262e', r: 0.35, m: 0.7 }, { c: '#b98a4a', r: 0.35, m: 0.9 }),
  lampGlow: make({ c: '#ffd9a0', e: '#ffb866', ei: 9 }, { c: '#efe0c0', e: '#ffe2b0', ei: 0.1 }),
  // The computer
  shell: make({ c: '#262c35', r: 0.42, m: 0.35 }, { c: '#e4d5b9', r: 0.5, m: 0.05 }),
  shellDark: make({ c: '#1a1f27', r: 0.6, m: 0.15 }, { c: '#a3937a', r: 0.6, m: 0.1 }),
  mesh: make({ c: '#0b0d10', r: 0.7, m: 0.5 }, { c: '#8f7a5c', r: 0.7, m: 0.2 }),
  glass: make({ c: '#0c1118', r: 0.22, o: 0.14 }, { c: '#fff3dc', r: 0.2, o: 0.1 }, glass),
  steel: make({ c: '#9aa3ad', r: 0.3, m: 1 }, { c: '#d9cfc0', r: 0.3, m: 1 }),
  aluminium: make({ c: '#59626e', r: 0.36, m: 1 }, { c: '#d8cdbb', r: 0.38, m: 1 }),
  lid: make({ c: '#a9b2bc', r: 0.27, m: 1 }, { c: '#e2d9cb', r: 0.3, m: 1 }),
  copper: make({ c: '#c8713d', r: 0.25, m: 1 }, { c: '#d98450', r: 0.26, m: 1 }),
  gold: make({ c: '#d9a748', r: 0.28, m: 1 }, { c: '#e0b050', r: 0.28, m: 1 }),
  solder: make({ c: '#a7afb8', r: 0.3, m: 1 }, { c: '#cfc8bd', r: 0.3, m: 1 }),
  epoxy: make({ c: '#0d0f12', r: 0.48 }, { c: '#2b2521', r: 0.5 }),
  plastic: make({ c: '#0b0d10', r: 0.5 }, { c: '#40322a', r: 0.55 }),
  plasticPale: make({ c: '#2a313a', r: 0.5 }, { c: '#d7c29c', r: 0.55 }),
  inductor: make({ c: '#23272d', r: 0.62, m: 0.3 }, { c: '#5b5047', r: 0.62, m: 0.2 }),
  ceramicPart: make({ c: '#8d6f52', r: 0.5 }, { c: '#c79a68', r: 0.5 }),
  resistor: make({ c: '#0a0b0d', r: 0.4 }, { c: '#1d1917', r: 0.4 }),
  shroud: make({ c: '#262c35', r: 0.38, m: 0.25 }, { c: '#ecdfc6', r: 0.45, m: 0 }),
  fan: make({ c: '#232a33', r: 0.4 }, { c: '#9aa57f', r: 0.5 }),
  cable: make({ c: '#0c0f13', r: 0.85 }, { c: '#8c3f22', r: 0.85 }),
  keycap: make({ c: '#323b47', r: 0.62 }, { c: '#efe2c6', r: 0.7 }),
  keycapAlt: make({ c: '#161b21', r: 0.62 }, { c: '#8d9b75', r: 0.7 }),
  substrate: make({ c: '#0f2a26', r: 0.45 }, { c: '#5f7f52', r: 0.5 }),
  silicon: make({ c: '#3b4250', r: 0.12, m: 0.85 }, { c: '#7d7672', r: 0.14, m: 0.85 }),
  // Small worlds
  tile: make({ c: TILE[0], r: 0.3 }, { c: TILE[1], r: 0.55 }, { clearcoat: 0.5, clearcoatRoughness: 0.25 }),
};

const young = new THREE.Color('#5f9a3c');
onTheme((t) => mats.leaf.color.lerp(young, t * theme.spring * 0.75));

/** A material that shines with the letter's or the data's colour. */
export function signal(color: { value: THREE.Color }, strength = 1, transparent = false): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ transparent });
  onTheme(() => m.color.copy(color.value).multiplyScalar(glow.value * strength));
  return m;
}

type Ink = { base: [string, string]; r: [string, string]; g: [string, string]; b: [string, string] };
/**
 * A printed surface. The texture says where each of three inks goes (red, green and blue channels);
 * the colours come from the theme. Used for circuit boards, paper cards and printed labels.
 */
export function printed(
  tex: THREE.Texture, ink: Ink,
  o: { metalG?: number; metalR?: number; lit?: [number, number]; bump?: number; rough?: number } & Extra = {},
): THREE.MeshPhysicalMaterial {
  const { metalG = 0, metalR = 0, lit = [0, 0], bump = 0, rough = 0.6, ...extra } = o;
  const m = new THREE.MeshPhysicalMaterial({ map: tex, roughness: rough, ...extra });
  if (bump) {
    m.bumpMap = tex;
    m.bumpScale = bump;
  }
  const u = {
    uBases: ends(ink.base), uRs: ends(ink.r), uGs: ends(ink.g), uBs: ends(ink.b), uLits: { value: lit }, ...sweep,
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `uniform vec3 uBases[2], uRs[2], uGs[2], uBs[2]; uniform float uLits[2]; vec4 ink; ${SWEEP}\nvoid main() {
        float day = swept(), uLit = mix(uLits[0], uLits[1], day);
        vec3 uBase = mix(uBases[0], uBases[1], day), uR = mix(uRs[0], uRs[1], day), uG = mix(uGs[0], uGs[1], day), uB = mix(uBs[0], uBs[1], day);`)
      .replace('#include <map_fragment>', `// Where ink glows, faint ink is made fainter still, so a band behind a word stays darker than the word.
        ink = pow(texture2D(map, vMapUv), vec4(1. + uLit * 2.2));
        diffuseColor.rgb *= mix(mix(mix(uBase, uB, ink.b), uR, ink.r), uG, ink.g);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = max(metalness, max(ink.g * ${metalG.toFixed(2)}, ink.r * ${metalR.toFixed(2)}));
        roughnessFactor = mix(roughnessFactor, 0.3, ink.g * ${metalG.toFixed(2)});`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += (uR * ink.r + uG * ink.g * 1.6 + uB * ink.b) * uLit;');
  };
  m.customProgramCacheKey = () => `printed${metalG}/${metalR}`;
  return m;
}

/** The air around a small world: brighter near the horizon, with a soft glow where the light comes from. */
export function backdrop(scene: THREE.Scene, low: [string, string], high: [string, string]): void {
  const u = { uLow: uniformPair(...low), uHigh: uniformPair(...high) };
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uLow, uHigh; void main(){ vec3 d = normalize(vD);
      gl_FragColor = vec4(mix(uLow, uHigh, smoothstep(-.02, .5, d.y)) + uLow * .8 * pow(max(dot(d, normalize(vec3(-.6, .16, -.75))), 0.), 5.), 1.); }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m);
  o.frustumCulled = false;
  o.renderOrder = -10;
  scene.add(o);
}
