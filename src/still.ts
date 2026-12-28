/** The still picture of the desk that stands in for the live scene, and the ruler both of them keep true. */
import { shapeOf, STILL, unitIn, type Free } from './content/desk';
import { nearestThing, readable } from './content/scale';
import type { Director } from './scene/journey';
import { $, calm, el } from './ui';

const marker = document.querySelector<HTMLElement>('#depth i')!;
let measured = '';
export function showRuler(metres: number): void {
  const depth = (Math.log10(2) - Math.log10(metres)) / 8;
  marker.style.top = `${Math.max(0, Math.min(1, depth)) * 100}%`;
  const text = readable(metres);
  if (text === measured) return;
  measured = text;
  const thing = nearestThing(metres);
  $('ruler').replaceChildren(el('span', { textContent: 'This view is ' }), `${text} wide`, el('span', { textContent: `. ${thing}` }));
}

/** Stands in for the live scene and hands over to it from the same camera, so the change cannot be seen. */
export class Still {
  private box = el('div', { id: 'still', ariaHidden: 'true' });
  private img = el('img', { alt: '', decoding: 'async' });
  /** Set once a letter has been pressed. The camera moves in, so the picture no longer follows the window. */
  private moving = false;
  /** Set once the live scene keeps the ruler true. */
  private handed = false;
  /** `free` is the part of the window that the words leave clear, and `theme` the light the desk stands in. */
  constructor(private free: () => Free, private theme: () => string) {
    // Nothing shows before the picture is there to fade in.
    this.img.onload = () => this.box.classList.add('in');
    this.box.append(this.img);
    $('view').before(this.box);
  }
  private get shape() {
    return shapeOf(innerWidth, innerHeight, this.free());
  }
  place(): void {
    const { box, img, shape } = this, s = STILL[shape], src = `${import.meta.env.BASE_URL}desk/${shape}-${this.theme()}.webp`;
    if (img.getAttribute('src') !== src) img.src = src;
    if (this.moving) return;
    const free = this.free(), unit = unitIn(innerWidth, innerHeight, free, shape), k = unit / s.unit;
    showRuler((innerWidth / unit) * 0.1);
    Object.assign(img, { width: s.w, height: s.h });
    box.style.transform = `translate(${(free.x + free.w / 2) * innerWidth - s.x * k}px, ${(free.y + free.h / 2) * innerHeight - s.y * k}px) scale(${k})`;
  }
  /** The key lights up and the camera starts towards it. */
  approach(letter: string): void {
    const s = STILL[this.shape], [x, y] = s.keys[letter], tap = el('i');
    this.box.querySelector('i')?.remove();
    Object.assign(tap.style, { left: `${x}px`, top: `${y}px` });
    this.box.append(tap);
    if (calm.matches) return;
    const now = this.now(), free = this.free(), zoom = now.a * (this.moving ? 1.15 : 2.1);
    // The key ends up most of the way to the middle of the clear part of the window.
    const to = (a: number, b: number) => a + (b - a) * 0.7;
    const cx = to(now.e + x * now.a, (free.x + free.w / 2) * innerWidth), cy = to(now.f + y * now.a, (free.y + free.h / 2) * innerHeight);
    this.moving = true;
    this.box.classList.add('moving');
    this.box.style.transform = `translate(${cx - x * zoom}px, ${cy - y * zoom}px) scale(${zoom})`;
    this.measure();
  }
  /** Keep the ruler true while the camera moves in. */
  private measure(): void {
    if (!this.box.isConnected || this.handed) return;
    showRuler((innerWidth / (this.now().a * STILL[this.shape].unit)) * 0.1);
    requestAnimationFrame(() => this.measure());
  }
  private now(): DOMMatrix {
    return new DOMMatrix(getComputedStyle(this.box).transform);
  }
  /** Put the live camera where this picture is now. Called for every frame while the picture fades out over it, `dt` seconds apart. */
  handOver(d: Director, dt = 0): void {
    this.handed = true;
    const s = STILL[this.shape], m = this.now(), free = this.free();
    d.stage.replaceStill(s.from, m.a * s.unit, m.e + s.x * m.a - (free.x + free.w / 2) * innerWidth, m.f + s.y * m.a - (free.y + free.h / 2) * innerHeight, dt);
  }
  remove(): void {
    this.box.remove();
  }
}
