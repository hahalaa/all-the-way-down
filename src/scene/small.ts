/** What every small world is made of: air that thickens with distance, one sun, and surfaces with a night and an afternoon colour. */
import * as THREE from 'three';
import { backdrop, mix, onTheme, uniformPair } from './look';
import type { V3 } from './kit';

type Pair = [string, string];
type Air = {
  low: Pair; high: Pair; fog: [number, number];
  /** Where the sun stands, its colour and strength, at night and in the afternoon. `reach` is how far from the middle things cast shadows. */
  night: { at: V3; color: string; power: number }; day: { at: V3; color: string; power: number }; reach: number;
};

export function smallWorld({ low, high, fog: [near, far], night, day, reach }: Air) {
  const scene = new THREE.Scene(), fog = new THREE.Fog('#000', near, far), air = uniformPair(...low);
  scene.fog = fog;
  scene.userData.fog = [near, far];
  backdrop(scene, low, high);
  onTheme(() => fog.color.copy(air.value));
  const sun = new THREE.DirectionalLight(), a = new THREE.Color(night.color).multiplyScalar(night.power), b = new THREE.Color(day.color).multiplyScalar(day.power);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: reach * 0.03, far: reach * 4.7 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = reach * 0.0018;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  onTheme((t) => {
    sun.color.copy(a).lerp(b, t);
    sun.position.set(...([0, 1, 2].map((i) => mix(night.at[i], day.at[i], t)) as V3));
  });
  return scene;
}

export function paint(night: string, day: string, roughness: number, metalness: number, extra: THREE.MeshPhysicalMaterialParameters = {}): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({ roughness, metalness, ...extra }), c = uniformPair(night, day);
  onTheme(() => m.color.copy(c.value));
  return m;
}

/** Dots are sized in screen pixels, so what they need to know changes with the window. */
export function fitDots(size: { value: number }): void {
  const fit = () => (size.value = innerHeight * Math.min(devicePixelRatio, 2) * 1.74);
  addEventListener('resize', fit);
  fit();
}
