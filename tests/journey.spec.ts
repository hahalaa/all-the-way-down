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
  await expect(page.locator('#part')).toContainText('pixel');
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

test('sources open and close', async ({ page }) => {
  await open(page, '#cells/a/night');
  await page.locator('summary').click();
  await page.getByRole('button', { name: 'Sources for this stop' }).click();
  await expect(page.locator('dialog a').first()).toHaveAttribute('href', /^https:/);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toBeHidden();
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
      return [['--ink', '--plate'], ['--quiet', '--plate'], ['--letter', '--plate'], ['--ink', '--key'], ['--on-press', '--press']].map(([a, b]) => {
        const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
        return { pair: `${a} on ${b}`, ratio: (hi + 0.05) / (lo + 0.05) };
      });
    }, theme);
    for (const { pair, ratio } of ratios) expect(ratio, `${pair}, ${theme}`).toBeGreaterThan(4.5);
  }
});
