/** The pages beyond the story. Each has words and controls in the caption, and most have a scene of the same name. */
import type { Director } from './scene/journey';
import { playground } from './playground';

export type Shell = {
  /** What this page kept in the link. */
  own: string;
  save(own: string): void;
  /** Draw the words again. */
  redraw(): void;
  travel(place: string): void;
  /** The live scene, once it shows this page. */
  director(): Director | undefined;
};
export type Room = {
  title: string;
  slow?: string;
  /** Whether its scene has a beginning and an end. */
  plays?: boolean;
  draw(): Node[];
  /** The camera has set off for this page. */
  live?(d: Director): void;
  close?(): void;
};

const ROOMS: Record<string, (shell: Shell) => Room> = { playground };
export const has = (place: string): boolean => Object.hasOwn(ROOMS, place);
export const open = (place: string, shell: Shell): Room => ROOMS[place](shell);
