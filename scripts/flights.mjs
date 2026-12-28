/**
 * Flies every flight frame by frame. Lists each frame in which some part of the picture changes far more than in the frames around it:
 * something popped in or out there.
 * Run `npm run dev -- --port 5199` first, then `node scripts/flights.mjs`. It flies four sets of flights side by side, which takes several minutes.
 * To fly only some, name them: `node scripts/flights.mjs 'desk key' 'lens cells'`.
 * A line with a few tiles is usually a part flying close past the camera. Look at anything larger, or with others near 0.
 */
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const first = await browser.newPage();
await first.goto('http://localhost:5199/');
const STOPS = await first.evaluate(async () => (await import('/src/content/stops.ts')).STOPS.map((s) => s.id));
await first.close();
const next = STOPS.slice(1).map((s, i) => [STOPS[i], s]);
// Back goes the other way, and a link or a press of the title can cross several stops at once.
const far = ['processor desk', 'transistor computer', 'computer processor', 'computer cells', 'desk heap', 'heap desk', 'desk pixel', 'return desk', 'desk playground', 'playground heap', 'cells playground', 'playground desk', 'processor transistor', 'gates atoms', 'atoms heap', 'part-graphics-chip part-core-group', 'part-adder part-logic-gate', 'part-logic-gate part-transistor', 'desk cache', 'cache save', 'save turns', 'turns desk', 'part-flash-chip part-flash-cell', 'part-flash-cell desk'].map((s) => s.split(' '));
const only = process.argv.slice(2);
const flights = [...next, ...next.map(([a, b]) => [b, a]), ...far].filter((f) => !only.length || only.includes(f.join(' ')));

let found = 0;
await Promise.all([[1440, 900, 'night'], [1440, 900, 'afternoon'], [390, 844, 'night'], [390, 844, 'afternoon']].map(async ([width, height, theme]) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.routeWebSocket(/./, () => {});
  await page.goto(`http://localhost:5199/#desk/k/${theme}`);
  await page.waitForSelector('html[data-complete]', { state: 'attached' });
  await page.waitForTimeout(1000);
  // Take over the page's own loop.
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    // The comparison looks at a small copy, so a small picture will do.
    Object.assign(window.director.stage.quality, { pixels: 0.4, fine: false });
  });
  for (const [from, to] of flights) {
    // By night a scene plays to its end before it is left. In the afternoon it is left halfway.
    const pops = await page.evaluate(async ([from, to, played]) => {
      const { director, travel } = window, view = document.getElementById('view'), small = document.createElement('canvas');
      small.width = 144;
      small.height = view.height > view.width ? 270 : 90;
      const c = small.getContext('2d', { willReadFrequently: true });
      travel(from, { cut: true });
      director.clock.value += played;
      director.time += played;
      for (let i = 0; i < 20; i++) director.frame(1 / 60);
      // How much each tile of the picture, 9 by 9 dots, changed since the frame before.
      const wide = small.width / 9, change = [];
      let was;
      const step = () => {
        director.frame(1 / 60);
        c.drawImage(view, 0, 0, small.width, small.height);
        const now = c.getImageData(0, 0, small.width, small.height).data, tiles = new Float32Array((wide * small.height) / 9);
        if (was) {
          for (let j = 0; j < now.length; j++) tiles[Math.floor((j >> 2) / small.width / 9) * wide + Math.floor(((j >> 2) % small.width) / 9)] += Math.abs(now[j] - was[j]) / 243;
          change.push(tiles);
        }
        was = now;
      };
      // Start before the press, so that a jump on the press itself stands out.
      for (let i = 0; i < 5; i++) step();
      travel(to);
      for (let i = 0, after = 0; after < 20 && i < 900; i++) {
        step();
        if (!director.stage.flying && !director.route.length) after++;
        if (i % 40 === 0) await new Promise((r) => setTimeout(r));
      }
      return change.flatMap((tiles, i) => {
        let most = 0, others = 0, count = 0;
        tiles.forEach((v, k) => {
          // Something that moves comes from a neighbouring tile. Something that pops does not.
          let near = 0;
          for (const d of [-3, -2, -1, 1, 2, 3]) for (const y of [-wide, 0, wide]) for (const x of [-1, 0, 1]) near = Math.max(near, change[i + d]?.[k + y + x] ?? 0);
          if (v < near * 1.8 + 6) return;
          count++;
          if (v > most) [most, others] = [v, near];
        });
        return count ? [`frame ${i - 3}: ${count} tiles, up to ${most.toFixed(0)}, others up to ${others.toFixed(0)}`] : [];
      });
    }, [from, to, theme === 'night' ? 13 : 5]);
    found += pops.length;
    if (pops.length) console.log(width, theme, `${from} to ${to}:`, pops.join('; '));
  }
  await page.close();
}));
await browser.close();
console.log(`${found} pops in ${flights.length * 4} flights`);
