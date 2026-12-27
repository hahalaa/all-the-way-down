/**
 * Flies every flight frame by frame and lists each frame that changes far more than the frames around it: something popped in or out.
 * Run `npm run dev -- --port 5199` first, then `node scripts/flights.mjs`. It takes about six minutes and should list nothing.
 */
import { chromium } from '@playwright/test';

const STOPS = ['desk', 'key', 'computer', 'system', 'processor', 'transistor', 'heap', 'lens', 'cells', 'pixel', 'return'];
const next = STOPS.slice(1).map((s, i) => [STOPS[i], s]);
// Back goes the other way, and a link or a press of the title can cross several stops at once.
const far = ['processor desk', 'transistor computer', 'computer processor', 'computer cells', 'desk heap', 'heap desk', 'desk pixel'].map((s) => s.split(' '));
const flights = [...next, ...next.map(([a, b]) => [b, a]), ...far];

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
let found = 0;
for (const [width, height] of [[1440, 900], [390, 844]]) for (const theme of ['night', 'afternoon']) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.routeWebSocket(/./, () => {});
  await page.goto(`http://localhost:5199/#desk/k/${theme}`);
  await page.waitForSelector('html[data-ready]');
  await page.waitForTimeout(4000);
  // Take over the page's own loop.
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  for (const [from, to] of flights) {
    const pops = await page.evaluate(async ([from, to]) => {
      const { director, travel } = window, view = document.getElementById('view'), small = document.createElement('canvas');
      small.width = 144;
      small.height = view.height > view.width ? 270 : 90;
      const c = small.getContext('2d', { willReadFrequently: true });
      travel(from, true);
      // Let the scene play to its end before leaving it.
      director.clock.value += 13;
      director.time += 13;
      for (let i = 0; i < 20; i++) director.frame(1 / 60);
      travel(to);
      const change = [];
      let was;
      for (let i = 0, after = 0; after < 90 && i < 600; i++) {
        director.frame(1 / 60);
        c.drawImage(view, 0, 0, small.width, small.height);
        const now = c.getImageData(0, 0, small.width, small.height).data;
        if (was) change.push(now.reduce((sum, v, j) => sum + Math.abs(v - was[j]), 0) / now.length);
        was = now;
        if (!director.stage.flying && !director.next) after++;
        if (i % 40 === 0) await new Promise((r) => setTimeout(r));
      }
      return change.flatMap((v, i) => {
        const near = [-3, -2, -1, 1, 2, 3].map((d) => change[i + d] ?? v).sort((a, b) => a - b)[4];
        return v > near * 1.6 && v > near + 0.9 ? [`frame ${i + 1}: ${v.toFixed(1)}, others up to ${near.toFixed(1)}`] : [];
      });
    }, [STOPS.indexOf(from), STOPS.indexOf(to)]);
    found += pops.length;
    if (pops.length) console.log(width, theme, `${from} to ${to}:`, pops.join('; '));
  }
  await page.close();
}
await browser.close();
console.log(`${found} pops in ${flights.length * 4} flights`);
process.exitCode = found ? 1 : 0;
