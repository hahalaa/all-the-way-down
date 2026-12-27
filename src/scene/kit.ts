/** Small helpers for building models out of simple shapes, and for drawing the textures printed on them. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type V3 = [number, number, number];
type Parent = THREE.Object3D;

/** The same "random" numbers every visit, so the model never changes between frames or screenshots. */
export function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

export function put<T extends THREE.Object3D>(parent: Parent, o: T, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0]): T {
  o.position.set(...at);
  o.rotation.set(...turn);
  parent.add(o);
  return o;
}

export function mesh(parent: Parent, g: THREE.BufferGeometry, m: THREE.Material, at?: V3, turn?: V3): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = !m.transparent;
  return put(parent, o, at, turn);
}

/** A box given by its centre and size; `r` rounds the edges, which is what catches the light. */
export function box(parent: Parent, m: THREE.Material, at: V3, [w, h, d]: V3, r = 0, turn?: V3): THREE.Mesh {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, r > 0.04 ? 4 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
  return mesh(parent, g, m, at, turn);
}

/** A cylinder along the y axis unless turned. */
export function rod(parent: Parent, m: THREE.Material, at: V3, r: number, h: number, turn?: V3, sides = 24, r2 = r): THREE.Mesh {
  return mesh(parent, new THREE.CylinderGeometry(r2, r, h, sides), m, at, turn);
}

export function tube(parent: Parent, m: THREE.Material, points: V3[], r: number, sides = 8): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  return mesh(parent, new THREE.TubeGeometry(curve, points.length * 8, r, sides), m);
}

export type Spot = { at: V3; size?: V3; turn?: V3 };
/** Many copies of one shape in one draw. */
export function copies(parent: Parent, g: THREE.BufferGeometry, m: THREE.Material, spots: Spot[]): THREE.InstancedMesh {
  const o = new THREE.InstancedMesh(g, m, spots.length);
  const d = new THREE.Object3D();
  spots.forEach((s, i) => {
    d.position.set(...s.at);
    d.scale.set(...(s.size ?? [1, 1, 1]));
    d.rotation.set(...(s.turn ?? [0, 0, 0]));
    d.updateMatrix();
    o.setMatrixAt(i, d.matrix);
  });
  o.castShadow = o.receiveShadow = !m.transparent;
  parent.add(o);
  return o;
}

export const unitBox = new THREE.BoxGeometry(1, 1, 1);

export function groupBy<K, T>(list: T[], key: (v: T) => K): Map<K, T[]> {
  const by = new Map<K, T[]>();
  for (const v of list) {
    const k = key(v);
    by.set(k, [...(by.get(k) ?? []), v]);
  }
  return by;
}

/** Join every plain mesh in a finished group into one mesh per material. Use it on anything that never moves apart. */
export function bake<T extends THREE.Object3D>(group: T): T {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const loose: THREE.Mesh[] = [];
  group.traverse((o) => {
    if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) loose.push(o);
  });
  for (const [m, list] of groupBy(loose, (o) => o.material as THREE.Material)) {
    if (list.length < 2) continue;
    const parts = list.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      o.removeFromParent();
      return g.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
    });
    const joined = new THREE.Mesh(mergeGeometries(parts), m);
    joined.castShadow = list[0].castShadow;
    joined.receiveShadow = list[0].receiveShadow;
    group.add(joined);
  }
  return group;
}

export const SANS = '"Alegreya Sans", sans-serif';
export const SERIF = 'Alegreya, serif';
export const MONO = '"Sometype Mono", monospace';

/** The three inks of a printed surface; see `printed` in look.ts. */
export const RED = '#f00', GREEN = '#0f0', BLUE = '#00f';

export function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = false): THREE.CanvasTexture {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const c = el.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, w, h);
  // Inks add up instead of covering each other, so one never erases another.
  c.globalCompositeOperation = 'lighter';
  draw(c);
  const t = new THREE.CanvasTexture(el);
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** A flat rectangle whose texture is upright when seen from +z. */
export function sheet(parent: Parent, m: THREE.Material, at: V3, w: number, h: number, turn?: V3): THREE.Mesh {
  return mesh(parent, new THREE.PlaneGeometry(w, h), m, at, turn);
}

/** Let the page answer the visitor before carrying on. */
export const breathe = (): Promise<void> => new Promise((r) => setTimeout(r));

/** The eight corners of a box, in the world that holds `space`. */
export function corners(b: THREE.Box3, space?: THREE.Object3D): THREE.Vector3[] {
  return Array.from({ length: 8 }, (_, i) => {
    const v = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z);
    return space ? space.localToWorld(v) : v;
  });
}

export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
/** How far `t` has got from `a` to `b`, eased at both ends. */
export const ramp = (t: number, a: number, b: number): number => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
