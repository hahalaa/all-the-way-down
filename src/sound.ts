/**
 * The sound of the place the visitor is at, all of it made here from noise and sine waves. Off until the visitor turns it on.
 * What is heard follows the width of the view, so it changes all the way down, and the notes follow what the scene is doing.
 */
import { KEYS } from './model/system';

export type Heard = {
  /** How wide the view is. */
  metres: number;
  /** 0 at night, 1 in the afternoon. */
  day: number;
  /** 0 in autumn, 1 in spring. */
  spring: number;
  /** Whether the computer has power, from 0 to 1. */
  power: number;
  /** How well a transistor in view conducts, from 0 to 1. */
  current: number;
  /** Notes that are due now, in steps above the letter's own note, which is 0. */
  notes: number[];
  letter: string;
};

/** Every key has a note of its own, a semitone from the next. The letters come first, from a. */
export const pitch = (letter: string): number => 146.8 * 2 ** ([...KEYS.keys()].indexOf(letter) / 12);
/** The other notes keep to a scale of five tones, in one octave above the middle of the piano, so that they fit any letter. */
export function tone(letter: string, step: number): number {
  if (!step) return pitch(letter);
  const root = 220 * 2 ** ((Math.log2(pitch(letter) / 220) % 1 + 1) % 1), scale = [0, 2, 4, 7, 9];
  return root * 2 ** ((scale[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12);
}
const between = (x: number, a: number, b: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));
/** How loud each layer is where the view is this wide. */
export function layers(metres: number): { room: number; fans: number; chip: number; deep: number } {
  const x = Math.log10(metres);
  return { room: 0.12 * between(x, -1.6, -0.6) + 0.88 * between(x, -0.5, 0.1), fans: between(x, -2.6, -0.7) * (1 - 0.8 * between(x, -0.3, 0.1)), chip: between(x, -5, -2.6) * (1 - between(x, -2.2, -0.9)), deep: between(x, -8.6, -5.5) * (1 - between(x, -4.6, -2.8)) };
}

export function speaker(ctx: AudioContext) {
  const out = ctx.createGain(), wet = ctx.createConvolver(), limit = ctx.createDynamicsCompressor();
  out.gain.value = 0;
  const noise = (seconds: number, shape: (x: number, i: number, n: number) => number, channels = 1) => {
    const n = Math.floor(seconds * ctx.sampleRate), b = ctx.createBuffer(channels, n, ctx.sampleRate);
    for (let c = 0; c < channels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = shape(Math.random() * 2 - 1, i, n);
    }
    return b;
  };
  wet.buffer = noise(2.2, (x, i, n) => x * (1 - i / n) ** 4, 2);
  out.connect(limit).connect(ctx.destination);
  wet.connect(out);

  // Each step leans on the last one, which takes the hiss out. The loop fades into its own start, so it has no click.
  let low = 0;
  const hush = noise(7, (x) => (low += (x - low) * 0.16) * 2.2), d = hush.getChannelData(0), over = ctx.sampleRate;
  for (let i = 0; i < over; i++) d[d.length - over + i] = d[d.length - over + i] * Math.cos((i / over) * Math.PI / 2) + d[i] * Math.sin((i / over) * Math.PI / 2);
  const gain = (to: AudioNode = out) => {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(to);
    return g;
  };
  /** Noise through one filter. */
  const band = (type: BiquadFilterType, frequency: number, q: number, to: AudioNode) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    Object.assign(s, { buffer: hush, loop: true, loopStart: 1 });
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    s.connect(f).connect(to);
    s.start(0, 1 + Math.random() * 5);
  };
  const hum = (frequency: number, to: AudioNode) => {
    const o = ctx.createOscillator();
    o.frequency.value = frequency;
    o.connect(to);
    o.start();
    return o;
  };

  const rain = gain(), street = gain(), cafe = gain(), fans = gain(), chip = gain(), deep = gain(), current = gain();
  band('highpass', 1400, 0.4, rain);
  band('lowpass', 260, 0.5, street);
  // Voices too far off to make out: three bands that swell and fade like syllables.
  const voices = [330, 620, 1150].map((f) => {
    const g = gain(cafe);
    band('bandpass', f, 2.4, g);
    return g;
  });
  band('lowpass', 420, 0.6, fans);
  const whir = gain(fans);
  whir.gain.value = 0.09;
  hum(118, whir);
  for (const f of [523.3, 784.9, 1047.8]) hum(f, chip);
  for (const f of [73.4, 110.3]) hum(f, deep);
  const flow = hum(220, current);

  const now = () => ctx.currentTime;
  const set = (g: GainNode, v: number, over = 0.25) => g.gain.setTargetAtTime(v, now(), over);
  /** One soft struck note. */
  function strike(f: number, loud: number, length: number, delay = 0) {
    const at = now() + delay, g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + 0.012);
    g.gain.exponentialRampToValueAtTime(loud * 0.001, at + length);
    g.connect(out);
    g.connect(wet);
    for (const [k, part] of [[1, 1], [2, 0.28], [3.01, 0.08]]) {
      const o = ctx.createOscillator(), p = ctx.createGain();
      o.frequency.value = f * k;
      p.gain.value = part;
      o.connect(p).connect(g);
      o.start(at);
      o.stop(at + length);
    }
  }
  const drop = (loud: number) => strike(1800 + Math.random() * 2600, 0.006 * loud, 0.06);
  const clink = (loud: number) => strike(2100 + Math.random() * 500, 0.012 * loud, 0.5);
  function chirp(loud: number) {
    const f = 2400 + Math.random() * 900;
    for (let i = 0; i < 3; i++) strike(f * (1 + (i % 2) * 0.12), 0.01 * loud, 0.12, i * 0.11);
  }

  let syllable = 0;
  return {
    async turn(on: boolean) {
      if (on) await ctx.resume();
      set(out, on ? 0.9 : 0, 0.2);
      if (!on) setTimeout(() => out.gain.value < 0.02 && ctx.suspend(), 1500);
    },
    /** Runs every frame, `dt` seconds after the last. */
    hear(h: Heard, dt: number) {
      const l = layers(h.metres), day = l.room * h.day;
      set(rain, 0.05 * l.room * (1 - h.day));
      set(street, 0.12 * l.room);
      set(cafe, 0.4 * day * (1 - 0.6 * h.spring));
      set(fans, 0.16 * l.fans * h.power, 0.5);
      set(chip, 0.0045 * l.chip * h.power);
      set(deep, 0.035 * l.deep);
      set(current, 0.03 * h.current, 0.08);
      flow.frequency.setTargetAtTime(tone(h.letter, 1), now(), 0.05);
      if ((syllable -= dt) < 0) {
        syllable = 0.09 + Math.random() * 0.16;
        for (const v of voices) set(v, Math.random() ** 2, 0.07);
      }
      if (Math.random() < dt * 9 * l.room * (1 - h.day)) drop(l.room);
      if (Math.random() < dt * 0.12 * day) (h.spring > 0.5 ? chirp : clink)(day);
      // Many at once would only be loud, so each is softer.
      for (const n of h.notes.slice(0, 6)) strike(tone(h.letter, n), n ? 0.05 / Math.sqrt(h.notes.length) : 0.11, n ? 0.7 : 2.4);
    },
  };
}
export type Speaker = ReturnType<typeof speaker>;
