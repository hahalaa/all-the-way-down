/** The few helpers that every page of the site uses. */
export const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const caption = $('caption');

export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  Object.assign(e, props);
  e.append(...kids);
  return e;
};
export const button = (text: string, onclick: () => void, className = 'plain link') => el('button', { type: 'button', className, textContent: text, onclick });
export const say = (...lines: string[]) => lines.map((textContent) => el('p', { textContent }));

/** Every site on hahalaa.github.io shares this storage, so each key names this site and only its own values count. */
export const saved = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(`all-the-way-down:${key}`);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(`all-the-way-down:${key}`, value);
    } catch { /* Private windows may refuse. The site works without it. */ }
  },
};

/** How much to explain: one or two plain sentences, a short paragraph, or exact terms with sources. */
export const DEPTHS = ['simple', 'curious', 'expert'] as const;
export type Depth = (typeof DEPTHS)[number];
const kept = saved.get('depth') as Depth;
/** `lens` is the Software Lens: whether names say what the software keeps in a part. */
export const reading = { lens: false, depth: DEPTHS.includes(kept) ? kept : ('curious' as Depth) };
