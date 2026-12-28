/** The scenes beyond the first ones, in the order they are built: what most people open first comes first. */
import type * as THREE from 'three';
import { breathe } from './kit';
import type { Exhibit } from './exhibit';
import { buildLinks } from './links';
import { buildPlay } from './play';

export type Site = { inside: THREE.Object3D; clock: { value: number } };

export async function* buildMore(site: Site): AsyncGenerator<Exhibit> {
  for (const build of [buildPlay, buildLinks]) {
    await breathe();
    yield build(site);
  }
}
