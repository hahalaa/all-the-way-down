/** Many programs taking turns on a few cores, one slice of time after another. The operating system's part is the model in system.ts. */
import { System } from './system';

/** Every program has a letter. The notes app is N, and it sleeps until a key is pressed. */
export const PROGRAMS = [...'ABCDEFGHIJKLMOPQRSTN'];
export const NOTES = 'N', SLICES = 24;

export type Turns = {
  /** Who runs in each slice, core by core. A core with nothing to do has undefined. */
  cores: (string | undefined)[][];
  /** The slice in which the notes app first ran after each key press. */
  answered: (number | undefined)[];
};

/** `busy` programs always have work to do. `keys` are the slices at whose end a key was pressed. */
export function turns(busy: number, count: number, keys: readonly number[] = []): Turns {
  const os = new System(count, PROGRAMS.map((p, i): [string, string] => [p, i < busy ? '' : p === NOTES ? 'a key' : 'something']));
  const cores = Array.from({ length: count }, (): (string | undefined)[] => []), answered = keys.map((): number | undefined => undefined);
  for (let s = 0; s < SLICES; s++) {
    for (let c = 0; c < count; c++) {
      const now = os.on(c)?.name;
      cores[c].push(now);
      if (now === NOTES) keys.forEach((k, i) => k < s && (answered[i] ??= s));
    }
    if (keys.includes(s)) os.wake('a key');
    // Every program still running goes to the back of the queue. The notes app has handled its key by now, and sleeps again.
    for (let c = 0; c < count; c++) {
      if (cores[c][s] === NOTES) os.sleep(c);
      else if (cores[c][s]) os.tick(c);
    }
  }
  return { cores, answered };
}
