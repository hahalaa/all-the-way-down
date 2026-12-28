/** The "What happens when..." pages: a short scene, a few things to change, and one line that says what came of it. */
import { QUESTIONS, type Question } from './content/what-if';
import type { Room, Shell } from './rooms';
import type { Diagram } from './scene/diagram';
import type { Race } from './scene/race';
import type { Saving } from './scene/save';
import type { Lanes } from './scene/turns';
import { addUp, took } from './model/cache';
import { saving, type Save } from './model/save';
import { NOTES, SLICES, turns } from './model/turns';
import { names } from './explore';
import { PAGES, showSources } from './sources';
import { button, calm, el, reading, say } from './ui';

PAGES.push(...QUESTIONS);

type Kit<S extends Diagram> = { shell: Shell; scene(): S | undefined; again(): void };
type Parts = { controls: Node[]; /** What the picture shows at this moment, or without a picture, how it ends. */ tell(t: number): string; live(): void };

const chip = (text: string, on: boolean, press: () => void) => {
  const b = button(text, press, 'chip');
  b.setAttribute('aria-pressed', String(on));
  return b;
};
const row = (name: string, ...kids: Node[]) => {
  const r = el('div', { className: 'row pick' }, el('span', { textContent: name }), ...kids);
  r.setAttribute('role', 'group');
  r.setAttribute('aria-label', name);
  return r;
};

function room<S extends Diagram>(q: Question, build: (kit: Kit<S>) => () => Parts) {
  return (shell: Shell): Room => {
    const scene = () => shell.director()?.exhibit<S>(q.id), said = el('p', { className: 'said', ariaLive: 'polite' });
    const parts = build({ shell, scene, again() {
      shell.redraw();
      shell.director()?.replay(calm.matches);
    } });
    let now: Parts;
    return {
      title: q.title, slow: q.slow || undefined, plays: true,
      draw() {
        now = parts();
        now.live();
        said.textContent = now.tell(shell.director()?.time ?? Infinity);
        return [...say(...q.intro[reading.depth]), ...now.controls, said, el('h3', { textContent: 'Where it happens' }), names(shell, q.parts), ...(reading.depth === 'expert' ? [button('Sources for this page', () => showSources(q))] : [])];
      },
      live: () => now.live(),
      frame(d) {
        const text = now.tell(d.time);
        if (said.textContent !== text) said.textContent = text;
      },
    };
  };
}
const about = (id: string) => QUESTIONS.find((q) => q.id === id)!;

const cache = room<Race>(about('cache'), ({ shell, scene, again }) => () => {
  const lines = shell.own === '8' ? 8 : 4, rows = took(addUp('rows', lines)), columns = took(addUp('columns', lines)), ns = (n: number) => n.toLocaleString('en');
  return {
    controls: [row('The cache has room for', ...[4, 8].map((n) => chip(`${n} lines`, n === lines, () => {
      shell.save(String(n));
      again();
    })))],
    tell: () => rows === columns
      ? `Both take ${ns(rows)} ns. A line from each of the eight rows fits in the cache now, so nothing is thrown out before its time, and the order no longer matters.`
      : `Along the rows takes ${ns(rows)} ns, down the columns ${ns(columns)} ns: ${(columns / rows).toFixed(0)} times as long. By the time the second program comes back to a row, its line has been thrown out.`,
    live: () => scene()?.set(lines),
  };
});

const save = room<Saving>(about('save'), ({ shell, scene, again }) => () => {
  const [, wait, at] = /^(w?)(\d+\.\d)?$/.exec(shell.own) ?? [], now: Save = { wait: !!wait, ...(at ? { pulled: Number(at) } : {}) };
  const keep = (s: Save) => shell.save(`${s.wait ? 'w' : ''}${s.pulled?.toFixed(1) ?? ''}`);
  const plug = button(now.pulled === undefined ? 'Pull the plug now' : 'Start again', () => {
    if (now.pulled !== undefined) {
      keep({ wait: now.wait });
      return again();
    }
    // Without a picture there is no moment to choose, so take the interesting one: just after the app said it was done.
    const d = shell.director(), pulled = Math.max(0.1, Math.min(11, d ? d.time : now.wait ? 5.8 : 4));
    keep({ ...now, pulled });
    shell.redraw();
    if (d && !d.pace) d.pace = 1;
    document.getElementById('plug')?.focus();
  }, 'go');
  plug.id = 'plug';
  return {
    live: () => scene()?.set(now),
    controls: [row('The app says “saved”', ...[false, true].map((w) => chip(w ? 'when the drive has it' : 'at once', w === now.wait, () => {
      keep({ wait: w });
      again();
    }))), el('div', { className: 'row' }, plug)],
    tell(t) {
      const m = saving(now, t);
      if (now.pulled !== undefined) {
        if (!m.power) return 'The power is gone, and with it everything in memory. The drive keeps what it has.';
        if (m.read < 1) return 'The power is back. The app asks the drive for the note.';
        if (m.file === 'new') return 'The new version is back. It was on the drive, and the map already led to it.';
        return m.told ? 'The old version is back. The app had said “saved”, but the new version was only in memory.' : `The old version is back. ${m.page ? 'The new page was not finished, so the map never led to it.' : 'The new one never reached the drive.'} The app had not yet said “saved”.`;
      }
      if (m.file === 'new') return m.told ? 'Saved, and safe. The map leads to the new page, and the old one can be cleared later.' : 'The page is full, and the map now leads to it.';
      if (m.page) return 'The drive is filling an empty page. The old version is still whole.';
      if (m.told) return 'The app says “saved”. The new version is in memory, and nowhere else yet.';
      return m.system ? 'The operating system is copying the note into its own memory.' : 'You press Save.';
    },
  };
});

const many = room<Lanes>(about('turns'), ({ shell, scene, again }) => {
  let keys: number[] = [];
  return () => {
    const [busy, cores] = (/^(1?\d)x([1248])$/.exec(shell.own) ?? [0, 12, 4]).slice(1).map(Number), live = () => scene()?.set({ busy, cores, keys });
    const change = (b: number, c: number) => {
      keys = [];
      shell.save(`${b}x${c}`);
      again();
    };
    const slider = el('input', { type: 'range', id: 'busy', min: '1', max: '19', value: String(busy) });
    slider.onchange = () => {
      change(Number(slider.value), cores);
      document.getElementById('busy')?.focus();
    };
    const label = el('label', {}, 'Programs with work to do: ', el('output', { textContent: String(busy) }));
    label.htmlFor = 'busy';
    slider.oninput = () => (label.querySelector('output')!.textContent = slider.value);
    const press = button('Press a key', () => {
      const d = shell.director(), at = d ? Math.floor((d.time / d.span!) * SLICES) : 5;
      if (at >= SLICES - 1) return;
      keys = [...keys.filter((k) => k !== at), at].sort((a, b) => a - b);
      live();
    }, 'go');
    return {
      live, controls: [el('div', { className: 'volts' }, label, slider), row('Cores', ...[1, 2, 4, 8].map((c) => chip(String(c), c === cores, () => change(busy, c)))), el('div', { className: 'row' }, press)],
      tell(t) {
        const at = Math.floor((t / (shell.director()?.span ?? 1)) * SLICES), last = keys.findLast((k) => k <= at), ran = last !== undefined && turns(busy, cores, keys).answered[keys.indexOf(last)];
        const share = busy <= cores ? `${busy === 1 ? 'One program has' : `${busy} programs have`} work to do, so each has a core to itself${busy < cores ? ', and the other cores rest' : ''}.` : `${busy} programs share ${cores === 1 ? 'one core' : `${cores} cores`}. Each runs ${Math.round((cores / busy) * 100)}% of the time.`;
        return ran === false || ran === undefined ? share : ran > at ? 'A key was pressed. The notes app (N) goes to the front of the queue.' : `${share} The notes app (${NOTES}) got the very next turn after the key.`;
      },
    };
  };
});

export const WHAT_IF: Record<string, (shell: Shell) => Room> = { cache, save, turns: many };
