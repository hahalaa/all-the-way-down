/** The stack and heap playground: buttons that take a small program one step further, beside its code and what just happened. */
import { and, INTRO, PAGE, tell } from './content/playground';
import type { Room, Shell } from './rooms';
import type { Play } from './scene/play';
import { hex } from './model/memory';
import { FUNCTIONS, pack, Playground, SHOWS, unpack, type Step } from './model/playground';
import { PAGES, showSources } from './sources';
import { button, calm, el, reading, say } from './ui';

PAGES.push(PAGE);

export function playground(shell: Shell): Room {
  let steps = unpack(shell.own), at = steps.length, play = new Playground(steps), timer = 0;
  const scene = () => shell.director()?.exhibit<Play>('playground');
  const code = el('pre', { className: 'code', tabIndex: 0, ariaLabel: 'The program so far' }), said = el('p', { className: 'said', ariaLive: 'polite' }), count = el('p', { className: 'hint' }), moves = el('div', { className: 'moves' }), more = el('p', { className: 'fine' }), table = el('div', { className: 'memory' });
  const undo = button('Step back', () => jump(at - 1), 'plain'), redo = button('Step forward', () => jump(at + 1), 'plain'), again = button('Start again', () => {
    steps = [];
    jump(0);
  }, 'plain');

  const show = () => {
    // Once main has returned, no frame is left.
    const s = play.state, now = s.frames.at(-1) ?? { name: 'main', slots: [] }, next = FUNCTIONS[Math.min(s.frames.length, FUNCTIONS.length - 1)];
    scene()?.show(s);
    const lines = s.code.slice(-60);
    code.replaceChildren(...lines.map((l, i) => el(i === lines.length - 1 ? 'mark' : 'span', { textContent: `${'  '.repeat(Math.min(l.depth, 9))}${l.text}\n` })));
    code.scrollTop = code.scrollHeight;
    said.textContent = tell(s);
    const used = s.blocks.filter((b) => b.used), gaps = s.blocks.filter((b) => !b.used), lost = used.filter((b) => b.lost).length;
    count.textContent = `Stack: ${s.frames.length} ${s.frames.length === 1 ? 'frame' : 'frames'}. Heap: ${used.length} in use${lost ? `, ${lost} of them lost` : ''}, ${gaps.reduce((n, b) => n + b.size, 0)} bytes free in ${gaps.length} ${gaps.length === 1 ? 'piece' : 'pieces'}.`;
    more.hidden = reading.depth !== 'expert';
    const v = now.slots.findLast((x) => x?.name === s.event.name), home = v && play.home(v.points);
    more.textContent = `Just run: ${s.ran.map((w) => w.text).join('; ')}.${v ? ` ${v.name} is at ${hex(v.points)} for the program. Its first byte is really in stick ${home!.stick + 1}, chip ${home!.chip + 1}.` : ''}`;
    undo.disabled = !at;
    redo.disabled = at >= steps.length;
    // The same memory in words, for screen readers and for devices without 3D.
    table.replaceChildren(
      el('h3', { textContent: 'The stack, newest first' }), el('ol', {}, ...s.frames.toReversed().slice(0, 8).map((f) => el('li', { textContent: `${f.name}: ${and(f.slots.filter((x) => x).map((x) => `${x!.name}${x!.state === 'freed' ? ' (already given back)' : ''}`)) || 'no variables'}` }))),
      el('h3', { textContent: 'The heap' }), el('ol', {}, ...s.blocks.map((b) => el('li', { textContent: `${b.used ? b.name : 'free'}, ${b.size} bytes${b.lost ? ', lost' : ''}` }))),
    );
    const act = (text: string, step: Step) => {
      const b = button(text, () => take(step));
      b.disabled = !play.can(step);
      return b;
    };
    const row = (name: string, ...kids: Node[]) => {
      const r = el('div', {}, el('span', { textContent: name }), ...kids);
      r.setAttribute('role', 'group');
      r.setAttribute('aria-label', name);
      return r;
    };
    const focus = moves.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : undefined;
    moves.replaceChildren(
      row(now.name, act(`Call ${next}`, { do: 'call' }), act('Return', { do: 'return' })),
      row('new object', ...[16, 32, 64].map((size) => act(`${size} bytes`, { do: 'new', size }))),
      ...now.slots.flatMap((x, slot) => (x && !s.over ? [row(x.name, act('Use', { do: 'use', slot }), act('Free', { do: 'free', slot }), act('Forget', { do: 'lose', slot }))] : [])),
    );
    // The buttons were made anew, so give the keyboard its place back.
    [...moves.querySelectorAll('button')].forEach((b) => (b.dataset.key = `${b.parentElement!.firstChild!.textContent === now.name ? 'now' : b.parentElement!.firstChild!.textContent} ${b.textContent!.split(' ')[0]}`));
    if (focus) (moves.querySelector<HTMLElement>(`[data-key="${focus}"]:enabled`) ?? moves.querySelector<HTMLElement>('button:enabled') ?? again).focus();
  };
  const jump = (to: number) => {
    clearInterval(timer);
    at = to;
    play = new Playground(steps.slice(0, at));
    shell.save(pack(steps.slice(0, at)));
    show();
  };
  const take = (s: Step) => {
    clearInterval(timer);
    if (!play.take(s)) return;
    steps = [...steps.slice(0, at), s];
    at++;
    shell.save(pack(steps));
    show();
  };
  /** Run a ready-made program one step at a time. Long ones get faster as they go. */
  const perform = (text: string) => {
    steps = unpack(text);
    jump(calm.matches ? steps.length : 0);
    let wait = 0;
    timer = window.setInterval(() => {
      if (at >= steps.length) return clearInterval(timer);
      if (wait-- > 0) return;
      wait = Math.max(0, 9 - at);
      // Straight on from here: going back to the start for each step would be slow near the end.
      play.take(steps[at++]);
      if (at === steps.length) shell.save(pack(steps));
      show();
    }, 90);
  };

  return {
    title: PAGE.title,
    draw() {
      show();
      return [
        ...say(...INTRO[reading.depth]), moves, said, el('div', { className: 'row' }, undo, redo, again),
        el('div', { className: 'shows' }, el('span', { textContent: 'Show me' }), ...SHOWS.map((s) => button(s.name, () => perform(s.steps)))),
        code, count, more, table, ...(reading.depth === 'expert' ? [button('Sources for this page', () => showSources(PAGE))] : []),
      ];
    },
    live: () => scene()?.show(play.state),
    close: () => clearInterval(timer),
  };
}
