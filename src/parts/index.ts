/**
 * The map of the computer: one file for each part, named after it. A new file here is a new part, with its name in the picture,
 * its page, its place in the search and in the list. No other part has to change.
 */
import type { V3 } from '../scene/kit';
import type { ClaimId } from '../content/claims';
import type { Depth } from '../ui';

export const GROUPS = ['On the desk', 'The base', 'Thinking', 'Remembering', 'Drawing', 'Power and heat', 'Connecting', 'Small parts', 'Foundations'] as const;

export type Part = {
  name: string;
  group: (typeof GROUPS)[number];
  /** The part it belongs to. Zooming out goes there. */
  inside: string;
  /** Its box in the picture: the middle and the size, measured in the space of the thing it sits on. */
  on: Space;
  at: V3;
  size: V3;
  /** Where its name points, if the middle of the box is a bad place. */
  pin?: V3;
  /** Which way to look at it from: sideways, then from above. */
  look?: [number, number];
  /** The scene that shows it. Without one, the camera simply goes to its box, and `moves` says what stands open or lifted. */
  scene?: string;
  moves?: Record<string, number>;
  /** What it is for, in one or two true sentences. */
  says: string;
  /** Other words people search for. */
  also?: string;
  /** Parts it is connected to. Lines of light run to them. */
  talks?: string[];
  /** What the software uses it for, or keeps in it now. `holds` says it in a few words, for the name in the picture when the Software Lens is on. */
  holds?: string;
  software?: string;
  /** The stop of the story that shows it at work. */
  watch?: string;
  /** The parts that are finished to full depth answer these as well. */
  more?: { looks: string; talk: string; missing: string; works: Record<Depth, string> };
  claims: ClaimId[];
};
/** The things a part can sit on. The director knows where each one is. */
export type Space = 'desk' | 'case' | 'die' | 'stick' | 'chip' | 'cells' | 'switch' | 'gates' | 'atoms' | 'graphics' | 'flash';

const files = import.meta.glob<Part>(['./*.ts', '!./index.ts'], { eager: true, import: 'default' });
export const PARTS: ReadonlyMap<string, Part> = new Map(Object.entries(files).map(([file, part]) => [file.slice(2, -3), part]));

/** The parts that belong to this one. */
export const within = (id: string): string[] => [...PARTS].flatMap(([k, p]) => (p.inside === id ? [k] : []));
/** This part and everything it is inside of, from the smallest to the desk. */
export function outward(id: string): string[] {
  const p = PARTS.get(id);
  return p ? [id, ...outward(p.inside)] : [];
}

/** Parts that match what someone typed, best first. Every word has to be found somewhere. */
export function search(text: string): string[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const rate = ([id, p]: [string, Part]) => {
    const name = p.name.toLowerCase(), other = (p.also ?? '').split(' '), all = `${name} ${p.also ?? ''} ${p.says} ${id}`.toLowerCase();
    if (!words.every((w) => all.includes(w))) return 0;
    // Other names are listed with the most usual one first.
    const listed = (w: string) => (other.includes(w) ? 6 - Math.min(4, other.indexOf(w)) : other.some((o) => o.startsWith(w)) ? 2 : 1);
    return words.reduce((sum, w) => sum + (name === w ? 9 : name.startsWith(w) ? 7 : name.includes(w) ? 4 : listed(w)), 0);
  };
  return [...PARTS].map((e) => [e[0], rate(e)] as const).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
