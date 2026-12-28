/** Lines of light from the part in view to the parts it talks to. */
import * as THREE from 'three';
import { put, ramp } from './kit';
import { Thread } from './paper';
import type { Exhibit } from './exhibit';
import type { Site } from './more';

const MOST = 6;
export type Links = Exhibit & { join(pairs: THREE.Vector3[][], width: number): void };

export function buildLinks({ inside, clock }: Site): Links {
  const g = put(inside, new THREE.Group()), threads = Array.from({ length: MOST }, () => new Thread(g, clock, 0.006, 'data'));
  let count = 0, since = 0;
  return {
    id: 'links', root: g, moves: {},
    shot: () => ({ world: 'desk', at: new THREE.Vector3(), yaw: 0, pitch: 0, w: 1, h: 1 }),
    /** `width` is how much the picture shows, so that the lines look equally thick near and far. */
    join(pairs, width) {
      count = Math.min(MOST, pairs.length);
      since = 0;
      pairs.slice(0, MOST).forEach(([a, b], i) => {
        // They rise over whatever lies between.
        const far = a.distanceTo(b), over = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0, far * 0.22 + 0.02));
        threads[i].route([a, a.clone().lerp(over, 0.6).setZ(over.z * 0.85 + a.z * 0.15), over, b.clone().lerp(over, 0.6).setZ(over.z * 0.85 + b.z * 0.15), b], 4 / width, width * 0.0022);
      });
    },
    busy: () => false,
    pose(_show, _t, _wide, dt) {
      g.visible = true;
      since += Math.abs(dt);
      threads.forEach((t, i) => t.reach(i < count ? ramp(since, 1.6 + i * 0.15, 3) : 0));
    },
  };
}
