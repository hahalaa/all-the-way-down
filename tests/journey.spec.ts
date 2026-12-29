import { expect, test, type Page } from '@playwright/test';
import { STOPS } from '../src/content/stops';
import { takeJourney } from '../src/model/app';

const open = async (page: Page, link = '') => {
  await page.goto(`./${link}`);
  await page.waitForSelector('html[data-ready]');
};
const heading = (page: Page) => page.locator('#caption :is(h1, h2)').first();

for (const theme of ['night', 'afternoon'] as const) {
  test(`the whole journey works from the keyboard at ${theme}`, async ({ page, baseURL }) => {
    const problems: string[] = [], elsewhere: string[] = [];
    let bytes = 0;
    page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('request', (r) => !/^(data|blob):/.test(r.url()) && !r.url().startsWith(new URL(baseURL!).origin) && elsewhere.push(r.url()));
    page.on('response', async (r) => (bytes += (await r.body().catch(() => Buffer.alloc(0))).length));
    // Reduced motion swaps the flights for dissolves, so this also covers that setting.
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme === 'night' ? 'dark' : 'light' });
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

    await page.keyboard.press('q');
    const j = takeJourney('q');
    for (const stop of STOPS.slice(1)) {
      await expect(heading(page)).toHaveText(stop.title);
      await expect(heading(page)).toBeFocused();
      for (const text of stop.text(j)) await expect(page.locator('#caption')).toContainText(text);
      if (stop.id === 'return') break;
      while (!(await page.evaluate(() => document.activeElement?.classList.contains('go')))) await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
    }
    await page.reload();
    await page.waitForSelector('html[data-ready]');
    await expect(heading(page)).toHaveText('Back at the desk');
    expect(problems).toEqual([]);
    expect(elsewhere).toEqual([]);
    expect(bytes).toBeLessThan(15e6);
  });
}

test('a flight arrives, and every part of the computer explains itself', async ({ page }) => {
  await open(page, '#key/m/night');
  await page.locator('.go').click();
  const tag = page.locator('#labels button', { hasText: 'Graphics card' });
  await tag.click();
  await expect(page.locator('#part')).toContainText('the colour of every dot on the screen');
});

test('the visitor can work the transistor', async ({ page }) => {
  await open(page, '#transistor/a/night');
  await page.locator('#volts').fill('0.7');
  await expect(page.locator('#reading')).toHaveText('0.70 V, on');
  await page.locator('#volts').fill('0');
  await expect(page.locator('#reading')).toHaveText('0.00 V, off');
});

test('the transistor stops playing by itself once the visitor takes over', async ({ page }) => {
  await open(page, '#transistor/a/night');
  await page.locator('#volts').fill('0.35');
  // Left alone, it would fold about six seconds in.
  await page.waitForTimeout(9000);
  await expect(page.locator('#reading')).toHaveText(/^0\.35 V/);
  await expect(page.locator('#fold')).toHaveText('Fold it into a fin');
});

test('a switch worked before the live picture is ready stays as it was left', async ({ page }) => {
  await page.goto('./#transistor/a/night');
  await page.locator('#volts').fill('0.35');
  await page.locator('#fold').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-ready');
  await expect(page.locator('#reading')).toHaveText(/^0\.35 V/);
  await page.waitForSelector('html[data-ready]');
  await page.waitForTimeout(3000);
  await expect(page.locator('#reading')).toHaveText(/^0\.35 V/);
  await expect(page.locator('#fold')).toHaveText('Unfold it flat');
});

test('the browser Back button returns to the stop before', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '#computer/m/night');
  await page.locator('.go').click();
  await expect(heading(page)).toHaveText('The operating system');
  await page.goBack();
  await expect(heading(page)).toHaveText('Inside the computer');
  await page.goForward();
  await expect(heading(page)).toHaveText('The operating system');
});

test('the way on is in view at every stop, however short the window', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [[844, 390], [1000, 600], [360, 640]]) {
    await page.setViewportSize({ width, height });
    for (const { id, title } of STOPS.slice(1)) {
      // Only the part after # changes from stop to stop, so the page loads once for each size.
      await open(page, `?${width}#${id}/w/night`);
      await expect(heading(page)).toHaveText(title);
      await expect(page.locator('.go')).toBeInViewport({ ratio: 1 });
    }
  }
});

test('a damaged link opens the start, and a good one opens its stop', async ({ page }) => {
  await open(page, '#nowhere/77/green');
  await expect(heading(page)).toHaveText('All the Way Down');
  await open(page, '?again#lens/z/night');
  await expect(heading(page)).toHaveText('The Software Lens');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
});

test('the sources popup closes with its X, Escape or a click outside, and the X stays in view', async ({ page }) => {
  await open(page, '#lens/a/night');
  await page.getByRole('button', { name: 'Expert' }).click();
  const popup = page.locator('dialog'), shut = popup.getByRole('button', { name: 'Close sources' });
  const show = async () => {
    await page.getByRole('button', { name: 'Sources for this stop' }).click();
    await expect(popup.locator('a').first()).toHaveAttribute('href', /^https:/);
    await popup.getByRole('button', { name: 'Every source on the site' }).click();
  };
  await show();
  await popup.evaluate((d) => d.scrollTo(0, d.scrollHeight));
  await expect(shut).toBeInViewport({ ratio: 1 });
  const [box, x] = [await popup.boundingBox(), await shut.boundingBox()];
  expect(x!.y - box!.y).toBeLessThan(24);
  expect(box!.x + box!.width - x!.x - x!.width).toBeLessThan(24);
  await shut.click();
  await expect(popup).toBeHidden();
  await show();
  await page.keyboard.press('Escape');
  await expect(popup).toBeHidden();
  await show();
  await popup.click({ position: { x: 5, y: 60 } });
  await expect(popup).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(popup).toBeHidden();
});

test('a theme saved by another site on the same address is ignored, and this site keeps its own', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  for (const [key, value] of [['theme', 'light'], ['theme', 'night'], ['all-the-way-down:theme', 'light'], ['all-the-way-down:theme', 'constructor']]) {
    await page.goto('./');
    await page.evaluate(([k, v]) => {
      localStorage.clear();
      localStorage.setItem(k, v);
    }, [key, value]);
    await page.reload();
    await expect(page.locator('html'), `${key} = ${value}`).toHaveAttribute('data-theme', 'afternoon');
    // Every colour comes from the theme, so a wrong one leaves the panels see-through.
    expect(await page.locator('#caption').evaluate((c) => getComputedStyle(c).backgroundColor)).toBe('rgb(243, 226, 191)');
  }
  await page.locator('#theme').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
});

test('a letter can be pressed as soon as the desk appears', async ({ page }) => {
  await page.goto('./');
  await expect.poll(() => page.locator('#still img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'k', exact: true }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-ready');
  await expect(heading(page)).toHaveText('The key');
  // The live picture takes over at the same stop and the still is gone.
  await page.waitForSelector('html[data-ready]');
  await expect(page.locator('#still')).toHaveCount(0);
  await expect(page.locator('#view')).toHaveClass('ready');
  await expect(heading(page)).toHaveText('The key');
});

test('each name stays near its dot and covers no other name or dot', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [stop, count] of [['computer', 7], ['processor', 5], ['transistor', 4], ['pixel', 1]] as const) {
    await open(page, `#${stop}/a/night`);
    await expect(page.locator('#labels .tag')).toHaveCount(count);
    await expect(page.locator('#labels circle')).toHaveCount(count);
    const names = await page.evaluate(() => {
      const dots = [...document.querySelectorAll('#labels circle')].map((c) => c.getBoundingClientRect()).map((r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 }));
      const far = (d: { x: number; y: number }, r: DOMRect) => Math.hypot(Math.max(r.left - d.x, 0, d.x - r.right), Math.max(r.top - d.y, 0, d.y - r.bottom));
      return [...document.querySelectorAll('#labels .tag')].map((t, i) => ({
        name: t.textContent, own: far(dots[i], t.getBoundingClientRect()), others: Math.min(999, ...dots.filter((_, k) => k !== i).map((d) => far(d, t.getBoundingClientRect()))),
        clear: [...document.querySelectorAll('#labels .tag, #menu, #theme, #gauge')].every((o) => {
          const [a, b] = [t.getBoundingClientRect(), o.getBoundingClientRect()];
          return o === t || a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        }),
      }));
    });
    for (const { name, own, others, clear } of names) {
      expect(own, `${name} covers its own dot`).toBeGreaterThan(8);
      expect(own, `${name} is far from its dot`).toBeLessThan(64);
      expect(others, `${name} covers another dot`).toBeGreaterThan(5);
      expect(clear, `${name} covers another name or a control`).toBe(true);
    }
  }
});

test('slow motion is explained where there is any, and nothing is said elsewhere', async ({ page }) => {
  await open(page, '#cells/a/night');
  // It says so on arrival, while the flight itself runs at normal speed.
  await expect(page.locator('#slow')).toBeHidden();
  await expect(page.locator('#slow')).toHaveText('Slow motion: 200 times slower than real life');
  await expect(page.locator('#slow')).toBeVisible();
  await expect(page.locator('#gauge')).toContainText('wide');
  await open(page, '?again#computer/a/night');
  await expect(page.locator('#slow')).toBeHidden();
  await expect(page.locator('body')).not.toContainText(/time is (stopped|running)/i);
});

test('without 3D the whole story is there as an illustrated page', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await open(page, '#desk/k/night');
  await expect(page.locator('#caption section')).toHaveCount(STOPS.length);
  for (const img of await page.locator('#caption img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  }
  await page.getByRole('button', { name: 'z', exact: true }).click();
  await expect(page.locator('#caption')).toContainText('your Z');
  await open(page, '?again#lens/z/night');
  await expect(page.getByRole('heading', { name: 'The Software Lens' })).toBeInViewport();
});

for (const [file, place, title] of [['more', 'atoms', 'Inside the silicon'], ['rooms', 'part-ssd', 'Solid-state drive']]) {
  test(`when the file "${file}" does not arrive, the page says so and can be loaded again`, async ({ page }) => {
    const missing = new RegExp(`/${file}-.*\\.js`);
    await page.route(missing, (r) => r.abort());
    await open(page, `#${place}/k/night`);
    const again = page.getByRole('button', { name: 'Load it again' });
    await expect(again).toBeVisible();
    await page.unroute(missing);
    await again.click();
    await expect(heading(page)).toHaveText(title);
    await page.waitForSelector('html[data-complete]', { state: 'attached' });
    await expect(again).toHaveCount(0);
  });
}

test('the picture is never empty while it gets less sharp', async ({ page }) => {
  type Watch = { watch: Promise<{ sizes: number; empty: number }> };
  await page.addInitScript(() => {
    // The site times its first pictures to choose a sharpness. Without the wait for the graphics chip, even a slow Mac starts at the full one.
    WebGL2RenderingContext.prototype.readPixels = () => {};
    (window as unknown as Watch).watch = (async () => {
      while (!document.querySelector('#view.ready')) await new Promise((r) => setTimeout(r));
      const view = document.querySelector('canvas')!, small = new OffscreenCanvas(8, 8).getContext('2d', { willReadFrequently: true })!, sizes = new Set<number>();
      let empty = 0;
      // This runs after the site's own frame. It is slow enough that the site lowers its sharpness.
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        dispatchEvent(new PointerEvent('pointermove'));
        const changed = !sizes.has(view.width) && sizes.size > 0;
        sizes.add(view.width);
        if (changed) {
          small.clearRect(0, 0, 8, 8);
          small.drawImage(view, 0, 0, 8, 8);
          if (small.getImageData(4, 4, 1, 1).data[3] === 0) empty++;
        }
        for (const end = performance.now() + 30; performance.now() < end;);
      }
      return { sizes: sizes.size, empty };
    })();
  });
  await open(page, '#computer/k/afternoon');
  const { sizes, empty } = await page.evaluate(() => (window as unknown as Watch).watch);
  expect(sizes).toBeGreaterThan(1);
  expect(empty).toBe(0);
});

test('losing the graphics context brings the visitor back to the same stop', async ({ page }) => {
  await open(page, '#heap/b/night');
  const back = page.waitForEvent('load');
  await page.evaluate(() => document.querySelector<HTMLCanvasElement>('#view')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await back;
  await page.waitForSelector('html[data-ready]');
  await expect(heading(page)).toHaveText('A bigger block');
});

test('text meets AA contrast in both themes', async ({ page }) => {
  await open(page);
  for (const theme of ['night', 'afternoon']) {
    const ratios = await page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
      const css = getComputedStyle(document.documentElement);
      const light = (name: string) => {
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(css.getPropertyValue(name).trim().slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return [['--ink', '--plate'], ['--quiet', '--plate'], ['--letter', '--plate'], ['--ink', '--key'], ['--on-press', '--press'], ['--mark', '--edge'], ['--wire', '--edge']].map(([a, b]) => {
        const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
        return { pair: `${a} on ${b}`, ratio: (hi + 0.05) / (lo + 0.05) };
      });
    }, theme);
    for (const { pair, ratio } of ratios) expect(ratio, `${pair}, ${theme}`).toBeGreaterThan(4.5);
  }
});

test('at the usual depth every caption fits its panel on a laptop', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone scrolls the words');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const letter of ['k', '7']) for (const { id, title } of STOPS) {
    await open(page, `#${id}/${letter}/night`);
    await expect(heading(page)).toHaveText(title);
    expect(await page.locator('#caption').evaluate((c) => c.scrollHeight - c.clientHeight), `${id} with ${letter}`).toBeLessThanOrEqual(0);
  }
});
