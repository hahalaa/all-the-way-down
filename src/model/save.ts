/**
 * Saving a file, and what is left of it when the power goes at any moment. Seconds of the scene, which leaves out most of the wait:
 * the operating system can keep the new version in memory for up to half a minute before it writes it to the drive.
 */

/** `wait` is a program that asks for the file to be on the drive before it says so. `pulled` is when the plug came out. */
export type Save = { wait: boolean; pulled?: number };
const COPY = [1, 2] as const, BACK = 2.2, TALE = 4.6;
export const END = 11.2;
const TIMES = { later: { write: [8, 9.8], switched: 10.3, told: 2.3 }, now: { write: [2.8, 4.6], switched: 5.1, told: 5.6 } } as const;

const part = (t: number, [from, to]: readonly [number, number]) => Math.max(0, Math.min(1, (t - from) / (to - from)));

export type Moment = {
  power: boolean;
  /** How much of the new version has arrived, from 0 to 1: in the operating system's copy, and in the empty page of the drive. */
  system: number;
  page: number;
  /** Which page the drive's map says the file is in. */
  file: 'old' | 'new';
  /** Whether the app has said that the note is saved. */
  told: boolean;
  /** After the power is back: how much the app has read from the drive. */
  read: number;
};

export function saving({ wait, pulled = Infinity }: Save, t: number): Moment {
  const { write, switched, told } = TIMES[wait ? 'now' : 'later'];
  // Nothing moves on without power.
  const at = Math.min(t, pulled), off = t >= pulled, back = off && t >= pulled + BACK;
  return {
    power: !off || back,
    system: off ? 0 : part(at, COPY),
    page: part(at, write),
    file: at >= switched ? 'new' : 'old',
    told: at >= told,
    read: off ? part(t, [pulled + BACK + 0.6, pulled + BACK + 1.8]) : 0,
  };
}
/** How long the scene plays. */
export const length = ({ pulled }: Save): number => (pulled === undefined ? END : pulled + TALE);
