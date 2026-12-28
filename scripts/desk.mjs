/** Takes the pictures of the desk that stand in for the live scene while it gets ready. Start `npx vite --port 5199` first, and have `cwebp` installed. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

mkdirSync('public/desk', { recursive: true });
const temp = mkdtempSync(join(tmpdir(), 'desk-'));
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const keys = {};
for (const shape of ['wide', 'tall']) for (const theme of ['night', 'afternoon']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  // Saving the keys below makes the dev server reload the page.
  await page.routeWebSocket(/./, () => {});
  await page.addInitScript((shape) => {
    // Blur and shading at the edges follow the window's size. Give them the size they have in a typical window, and leave out the film grain.
    const [w, h, unit, W, H, UNIT] = shape === 'wide' ? [2420, 1700, 100, 1440, 900, 72] : [2016, 1494, 90, 390, 844, 51];
    const { shaderSource } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.shaderSource = function (shader, text) {
      shaderSource.call(this, shader, text.replace('* r * .018', `* r * ${((0.018 * (H / UNIT) * unit) / h).toFixed(6)}`)
        .replace('* vec2(1.05, 1.);', `* vec2(${((1.05 * (w / unit) * UNIT) / W).toFixed(4)}, ${(((h / unit) * UNIT) / H).toFixed(4)});`)
        .replace('c += (ign(gl_FragCoord.xy + fract(uTime) * 61.) - .5)', 'c += 0.'));
    };
  }, shape);
  await page.goto(`http://localhost:5199/#desk/a/${theme}`);
  await page.waitForSelector('html[data-ready]');
  await page.evaluate(async (theme) => {
    window.here.theme = theme;
    window.showTheme();
  }, theme);
  await page.waitForTimeout(3500);
  const at = await page.evaluate(async (shape) => {
    const { STILL } = await import('/src/content/desk.ts'), { KEYS } = await import('/src/model/system.ts'), s = STILL[shape], { director: d } = window;
    d.landscape = shape === 'wide';
    Object.assign(d.stage.quality, { pixels: 1, fine: shape === 'wide' });
    // Take over the page's own loop, or it would keep moving the camera.
    window.requestAnimationFrame = () => 0;
    await new Promise((r) => setTimeout(r, 100));
    d.resize = () => {};
    d.stage.resize(s.w, s.h, { x: s.x / s.w - 0.5, y: s.y / s.h - 0.5, w: 1, h: 1 });
    d.stage.go(d.shot('desk'), 0);
    d.stage.replaceStill(s.from, s.unit, 0, 0, 0);
    d.clock.value = 0.8;
    d.stage.still = false;
    d.stop = 'desk';
    d.frame(0);
    const url = document.getElementById('view').toDataURL('image/png');
    const spots = Object.fromEntries([...KEYS.keys()].map((k) => {
      const p = d.stage.project(d.room.keyboard.where(k, 0));
      return [k, [Math.round(p.x), Math.round(p.y)]];
    }));
    return { url, spots };
  }, shape);
  keys[shape] = at.spots;
  const png = join(temp, `${shape}-${theme}.png`);
  writeFileSync(png, Buffer.from(at.url.split(',')[1], 'base64'));
  execFileSync('cwebp', ['-quiet', '-q', '84', '-m', '6', '-sharp_yuv', png, '-o', `public/desk/${shape}-${theme}.webp`]);
  await page.close();
}
writeFileSync('src/content/desk-keys.json', `${JSON.stringify(keys)}\n`);
await browser.close();
