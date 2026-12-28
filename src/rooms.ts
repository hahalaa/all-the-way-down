/** The pages beyond the story. Each has words and controls in the caption, and a scene. */
import type { Director } from './scene/journey';
import type { Label } from './scene/exhibit';
import { apart, isPart, partPage } from './explore';
import type { Part } from './parts';
import { playground } from './playground';
import { WHAT_IF } from './what-if';

export { finder } from './explore';
export { PARTS } from './parts';
export { QUESTIONS } from './content/what-if';
export { speaker } from './sound';

export type Shell = {
  /** What this page kept in the link. */
  own: string;
  save(own: string): void;
  /** Draw the words again. */
  redraw(): void;
  travel(place: string): void;
  /** Set off for a place, with the visitor's scrolling to move the camera along. */
  dive(place: string): void;
  /** The live scene, once it shows this page. */
  director(): Director | undefined;
};
export type Room = {
  title: string;
  slow?: string;
  /** Whether its scene has a beginning and an end. */
  plays?: boolean;
  /** The scene it shows, if that goes by another name than the page, and the part in the middle of it. */
  scene?: string;
  focus?: Part;
  draw(): Node[];
  /** The camera has set off for this page. */
  live?(d: Director): void;
  /** Runs for every frame, for words that follow the scene. */
  frame?(d: Director): void;
  /** Names in the picture that lead to other pages, and the one that is chosen. */
  names?(d: Director): Label[];
  choose?(id: string): void;
  picked?: string;
  /** Scrolling or pinching at a point of the window. `by` is above 0 for outwards. */
  zoom?(d: Director, by: number, x: number, y: number): void;
  /** Dragging, in pixels. Returns whether the page used it, so that the view stays where it is. */
  drag?(d: Director, x: number, y: number): boolean;
  close?(): void;
};

const ROOMS: Record<string, (shell: Shell) => Room> = { playground, apart, ...WHAT_IF };
export const has = (place: string): boolean => Object.hasOwn(ROOMS, place) || isPart(place);
export const open = (place: string, shell: Shell): Room => (isPart(place) ? partPage(shell, place) : ROOMS[place](shell));
