/** Turning a width in metres into words, and into something the reader has held or heard of. */
const THINGS: [number, string][] = [
  [0.6, 'A doorway is about 80 cm.'], [0.2, 'A4 paper is 30 cm long.'], [0.012, 'A one-euro coin is 2.3 cm.'],
  [0.0015, 'A long grain of rice is over 6 mm.'], [0.0001, 'Paper is about 0.1 mm thick.'], [3e-5, 'A hair is about 80 micrometres.'],
  [4e-6, 'A red blood cell is 8 micrometres.'], [4e-7, 'A gut bacterium is 2 micrometres.'], [0, 'DNA is 2.5 nanometres across.'],
];
export const nearestThing = (metres: number): string => THINGS.find(([from]) => metres >= from)![1];

export function readable(metres: number): string {
  const units: [number, string][] = [[1, 'metres'], [0.01, 'cm'], [0.001, 'mm'], [1e-6, 'micrometres'], [1e-9, 'nanometres']];
  const [size, name] = units.find(([s]) => metres >= s) ?? units[4];
  const n = metres / size;
  return `${n >= 100 ? Math.round(n / 10) * 10 : n >= 10 ? Math.round(n) : n.toFixed(1)} ${name}`;
}
