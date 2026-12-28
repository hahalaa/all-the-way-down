import type * as THREE from 'three';
import type { Journey } from '../model/app';
import type { Shot, World } from './stage';

/** `part` is what the name belongs to, as the corners of one or more boxes. */
export type Label = { id: string; text: string; at: THREE.Vector3; part: THREE.Vector3[][] };

/** Everything that opens, lifts or appears, from 0 to 1. Exhibits add their own name to the list. */
export type Moves = Record<string, number>;

/** A scene that is fetched once the first picture is live, so it costs nothing while the site loads. */
export type Exhibit = {
  id: string;
  /** What to get ready for drawing. It has already been added to its scene. */
  root: THREE.Object3D;
  /** The small world it brings along, under its own name. Without one it stands among the parts of the computer. */
  world?: World;
  /** What stands open or lifted while this shows. */
  moves: Moves;
  shot(wide: boolean): Shot;
  /** How many seconds it plays for, if it plays. */
  span?: number;
  prepare?(j: Journey): void;
  /** `show` runs from 0 to 1 as it arrives, and `t` is seconds since then. */
  pose(show: number, t: number, wide: boolean, dt: number): void;
  /** Whether the computer has power. A scene that says nothing about it leaves it on. */
  power?(): boolean;
  /** Whether something is moving that the time alone does not explain, so the shadows have to follow. */
  busy?(): boolean;
  labels?(t: number): Label[];
  /** What no name may cover, as the corners of boxes. */
  uncovered?(): THREE.Vector3[][];
};
