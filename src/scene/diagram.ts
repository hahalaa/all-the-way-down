/** A diagram that floats in front of the motherboard: tiles and cards on one group, which grows as the camera arrives. */
import * as THREE from 'three';
import { clamp, put, ramp } from './kit';
import { Card, Tiles } from './paper';
import { T } from './software';
import type { Exhibit } from './exhibit';
import type { Journey } from '../model/app';
import type { Site } from './more';

export type Pen = (c: CanvasRenderingContext2D) => void;
type Plan = {
  id: string;
  /** How much of the world to show. */
  w: number;
  h: number;
  /** How many tiles it needs at most. */
  tiles: number;
  /** The seconds it plays for. */
  span(): number;
  prepare?(j: Journey): void;
  /** Lay the cards out. Runs again after `changed`. */
  cards(card: (x: number, y: number, w: number, h: number, draw: Pen) => void): void;
  /** Set every tile for this moment. */
  tell(tiles: Tiles, t: number): void;
  power?(t: number): boolean;
};
/** The words on the page change what the diagram shows, and say so with `changed`. */
export type Diagram = Exhibit & { changed(): void };

export function diagram({ inside }: Site, p: Plan): Diagram {
  // Tall ones stand higher, clear of the graphics card.
  const y = Math.max(1.95, 1.28 + p.h / 2), g = put(inside, new THREE.Group(), [1.2, y, 1.35]), tiles = new Tiles(g, p.tiles, T * 0.93, T * 1.05);
  let cards: Card[] = [], stale = true, time = 0;
  return {
    id: p.id, root: g, moves: { door: 1, cooler: 1 },
    get span() {
      return p.span();
    },
    shot: () => ({ world: 'desk', at: new THREE.Vector3(1.2, y, 1.37), yaw: 0.09, pitch: 0.07, w: p.w, h: p.h, aperture: 1.2 }),
    prepare(j) {
      p.prepare?.(j);
      stale = true;
    },
    changed: () => void (stale = true),
    power: () => p.power?.(time) ?? true,
    pose(show, t) {
      g.visible = show > 0.001;
      if (!g.visible) return;
      if (stale) {
        stale = false;
        for (const c of cards) c.remove();
        cards = [];
        p.cards((x, y, w, h, draw) => {
          const c = new Card(g, w, h, 1200, draw);
          c.group.position.set(x, y, 0);
          cards.push(c);
        });
      }
      g.scale.setScalar(Math.max(0.001, ramp(show, 0.05, 1)));
      time = clamp(t, 0, p.span());
      p.tell(tiles, time);
      tiles.done();
    },
  };
}
