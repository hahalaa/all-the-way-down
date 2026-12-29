/**
 * Measures loading and frame times on the built site, with an empty cache and shaders this Mac has never compiled.
 * Run `npm run build`, then `caffeinate -dimsu node scripts/speed.mjs [laptop] [phone] [slow] [address]`. Without an address it serves `dist` itself.
 * A visit takes about a minute. They run one after another, because two browsers sharing the graphics chip would spoil the frame times.
 * Mains power, please: on a low battery macOS slows the graphics chip.
 */
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const VISITS = { laptop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 }, slow: { width: 1440, height: 900 } };
const words = process.argv.slice(2), PORT = 4199, address = words.find((w) => w.startsWith('http')), site = address ?? `http://localhost:${PORT}/`;
const wanted = words.filter((w) => w in VISITS), visits = wanted.length ? wanted : Object.keys(VISITS);
const server = address ? undefined : spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
if (server) await new Promise((r) => setTimeout(r, 1500));
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const at = (list, share) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * share))] ?? 0;
const f = (v) => `${v.toFixed(v < 100 ? 1 : 0)} ms`;

/** One visit: load, press a letter, and take every flight of the story. On the slow connection only the loading matters. */
async function visit(name) {
  const viewport = VISITS[name], slow = name === 'slow';
  const context = await browser.newContext(name === 'phone' ? { viewport, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport });
  const page = await context.newPage();
  let bytes = 0;
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));
  if (slow) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 20, downloadThroughput: 1.25e6, uploadThroughput: 1.25e6 });
  await page.addInitScript((salt) => {
    const { createShader, shaderSource, fenceSync } = WebGL2RenderingContext.prototype, vertexes = new WeakSet(), seen = (window.seen = { gaps: [], draws: [], desk: 0 });
    // Asking the graphics driver which kind a shader is would hold up the page, and spoil the times.
    WebGL2RenderingContext.prototype.createShader = function (type) {
      const s = createShader.call(this, type);
      if (type === this.VERTEX_SHADER) vertexes.add(s);
      return s;
    };
    WebGL2RenderingContext.prototype.shaderSource = function (s, text) {
      // The browser drops comments when it translates a shader for the Mac, so it takes a real instruction, one that never runs, to make it new.
      const vertex = vertexes.has(s);
      shaderSource.call(this, s, text.replace(/void main\s*\(\s*\)\s*\{/, (m) => `${m} if (${vertex ? 'float(gl_VertexID)' : 'gl_FragCoord.x'} < -${salt}) ${vertex ? '{ gl_Position = vec4(0.); return; }' : 'discard;'}`));
    };
    // The site marks the end of every frame it draws, so this counts drawn frames and not calls to requestAnimationFrame.
    WebGL2RenderingContext.prototype.fenceSync = function (...a) {
      if (document.querySelector('#view.ready')) seen.draws.push(performance.now());
      return fenceSync.apply(this, a);
    };
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      seen.gaps.push([last, now - last]);
      last = now;
      if (!seen.desk && document.querySelector('#still.in')) seen.desk = now;
      if (!seen.live && document.querySelector('#view.ready')) seen.live = now;
      setTimeout(tick, 4);
    };
    tick();
  }, (1 + Math.random() * 1e4).toFixed(4));
  await page.goto(site);
  await page.waitForSelector('html[data-ready]', { timeout: 60_000 });
  await page.waitForTimeout(1000);
  // The slow-motion line waits for the flight to end, so it says when the camera has landed.
  const landed = async () => {
    await page.waitForFunction(() => !document.getElementById('slow').classList.contains('ahead'), undefined, { polling: 100 });
    await page.waitForTimeout(900);
  };
  if (!slow) {
    await page.keyboard.press('k');
    await landed();
    while ((await page.evaluate(() => document.body.dataset.stop)) !== 'return') {
      await page.locator('.go').click();
      await landed();
    }
  }
  const s = await page.evaluate(() => window.seen);
  await context.close();
  const frames = s.draws.slice(1).map((t, i) => t - s.draws[i]);
  return {
    desk: s.desk, live: s.live, bytes, loadFreeze: Math.max(...s.gaps.filter(([t]) => t < s.live).map(([, d]) => d)),
    liveFreeze: Math.max(...s.gaps.filter(([t]) => t >= s.live).map(([, d]) => d)), p95: at(frames, 0.95), worst: Math.max(...frames), over34: frames.filter((d) => d > 34).length, frames: frames.length,
  };
}

try {
  for (const name of visits) {
    const r = await visit(name);
    console.log(`${name}: desk ${f(r.desk)}, live 3D ${f(r.live)}, longest freeze loading ${f(r.loadFreeze)} and after ${f(r.liveFreeze)}; ${r.frames} frames, 95% within ${f(r.p95)}, longest ${f(r.worst)}, ${r.over34} over 34 ms; ${(r.bytes / 1e6).toFixed(2)} MB`);
  }
} finally {
  await browser.close();
  if (server) process.kill(-server.pid);
}
