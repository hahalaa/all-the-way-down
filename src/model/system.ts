/** The operating system's part: many programs, a few cores, and hardware that interrupts. */

export type Program = { name: string; state: 'running' | 'ready' | 'waiting'; core: number; waitingFor: string };

const NAMES: [string, string][] = [
  ['notes', 'a key'], ['browser', ''], ['music', ''], ['photos', ''], ['window manager', ''],
  ['mail', 'the network'], ['clock', 'a timer'], ['calendar', 'a timer'], ['chat', 'the network'], ['updater', 'a timer'],
  ['printer service', 'the network'], ['file search', 'the drive'], ['backup', 'a timer'], ['weather', 'the network'],
  ['volume control', 'a click'], ['clipboard', 'a copy'], ['screen saver', 'a timer'], ['maps', 'the network'],
  ['password store', 'a request'], ['font service', 'a request'], ['headphones', 'a device'], ['Wi-Fi', 'the network'],
  ['log keeper', 'a message'], ['battery backup', 'a timer'],
];

export class System {
  readonly programs: Program[];
  /** The programs ready to run, longest wait first. */
  private queue: Program[] = [];
  constructor(readonly cores = 4, names = NAMES) {
    this.programs = names.map(([name, waitingFor]) => ({ name, waitingFor, state: waitingFor ? 'waiting' : 'ready', core: -1 }));
    this.queue = this.programs.filter((p) => p.state === 'ready');
    this.fill();
  }

  on(core: number): Program | undefined {
    return this.programs.find((p) => p.core === core);
  }
  private fill(): void {
    for (let c = 0; c < this.cores; c++) {
      if (this.on(c)) continue;
      const p = this.queue.shift();
      if (p) Object.assign(p, { state: 'running', core: c });
    }
  }
  /** A program's turn is over: it goes to the back of the queue and the next one starts. */
  tick(core: number): void {
    const p = this.on(core);
    if (p) {
      Object.assign(p, { state: 'ready', core: -1 });
      this.queue.push(p);
    }
    this.fill();
  }
  /** The program on this core has nothing left to do until something happens. */
  sleep(core: number): void {
    const p = this.on(core);
    if (p) Object.assign(p, { state: 'waiting', core: -1 });
    this.fill();
  }
  /** What a program was waiting for has happened, so it goes to the front of the queue. */
  wake(waitingFor: string): Program[] {
    const woken = this.programs.filter((p) => p.state === 'waiting' && p.waitingFor === waitingFor);
    for (const p of woken) p.state = 'ready';
    this.queue.unshift(...woken);
    return woken;
  }
}

/** Keyboards report a key's position number, not a letter. These are the USB numbers for the keys that start the journey, as runs of neighbours. */
const RUNS: [number, string][] = [[4, 'abcdefghijklmnopqrstuvwxyz1234567890'], [45, '-=[]\\'], [51, ";'`,."]];
export const KEYS: ReadonlyMap<string, number> = new Map(RUNS.flatMap(([from, run]) => [...run].map((c, i) => [c, from + i] as const)));
const BACK = new Map([...KEYS].map(([c, n]) => [n, c]));
export const keyNumber = (char: string): number => {
  const key = KEYS.get(char);
  if (key === undefined) throw new Error(`${char} is not a key of this journey`);
  return key;
};
/** The driver's job: turn that number back into a character, using the keyboard layout. */
export const driver = (key: number): string => BACK.get(key)!;
