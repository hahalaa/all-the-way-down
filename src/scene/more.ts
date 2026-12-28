/** The scenes beyond the first ones, in the order they are built: what most people open first comes first. */
import type * as THREE from 'three';
import { breathe } from './kit';
import type { Exhibit } from './exhibit';
import { buildAtoms } from './atoms';
import { buildCode } from './code';
import { buildFlash } from './flash';
import { buildGates } from './gates';
import { buildGraphics } from './graphics';
import { buildLinks } from './links';
import { buildPlay } from './play';
import { buildRace } from './race';
import { buildSave } from './save';
import { buildTurns } from './turns';
import type { World } from './stage';

/** What the scenes stand on: the inside of the case, its graphics card, and the spot on the chip where the single transistor is. */
export type Site = { inside: THREE.Object3D; card: THREE.Object3D; clock: { value: number }; anchor: World['anchor'] };

export async function* buildMore(site: Site): AsyncGenerator<Exhibit> {
  for (const build of [buildCode, buildGates, buildAtoms, buildGraphics, buildPlay, buildLinks, buildRace, buildSave, buildTurns, buildFlash]) {
    await breathe();
    yield build(site);
  }
}
