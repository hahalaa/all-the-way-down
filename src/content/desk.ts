/** The first view, shared by the live 3D scene and the still picture that stands in for it while it gets ready. */
import places from './desk-keys.json';

/** How far the camera sees from top to bottom, in degrees, and half the height it sees at a distance of 1. */
export const FOV = 32, HALF_VIEW = Math.tan((FOV * Math.PI) / 360);

/** The part of the window that no text covers, as fractions. */
export type Free = { x: number; y: number; w: number; h: number };
export type Shape = 'wide' | 'tall';
export const shapeOf = (w: number, h: number, free: Free): Shape => (w * free.w > 620 && w * free.w > h * free.h * 0.8 ? 'wide' : 'tall');

/** How much of the desk must fit in the free part of the window, in the scene's units of 10 cm. */
export const DESK = { wide: { w: 12.7, h: 7.4 }, tall: { w: 6.5, h: 7.2 } };

/**
 * The stills, made by scripts/desk.mjs. `x` and `y` say where the middle of the view is, `unit` how many pixels 10 cm takes there,
 * and `from` how far away the camera stood. `keys` says where each letter is on the keyboard.
 */
export const STILL = {
  wide: { w: 2420, h: 1700, x: 1500, y: 800, unit: 100, from: 20, keys: places.wide as Record<string, number[]> },
  tall: { w: 2016, h: 1494, x: 1422, y: 540, unit: 90, from: 24, keys: places.tall as Record<string, number[]> },
};

/** The size of 10 cm in CSS pixels at the middle of the view, for a window. */
export const unitIn = (w: number, h: number, free: Free, shape: Shape): number => Math.min((h * free.h) / DESK[shape].h, (w * free.w) / DESK[shape].w);
