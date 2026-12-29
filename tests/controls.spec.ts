import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page, link: string) => {
  await page.goto(`./${link}`);
  await page.waitForSelector('html[data-complete]', { state: 'attached' });
};
const time = (page: Page) => page.locator('#time').evaluate((i: HTMLInputElement) => Number(i.value));

test('the playground shows a leak, a use after free, gaps and a stack overflow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '#playground/a/night');
  const said = page.locator('.said'), press = (name: string) => page.getByRole('button', { name, exact: true }).click();
  await press('Call makeCake');
  await press('32 bytes');
  await press('Return');
  await expect(said).toContainText('Nobody gave back cake');
  await press('Step back');
  await expect(said).toContainText('cake is a block of 32 bytes');
  await press('Free');
  await press('Use');
  await expect(said).toContainText('use after free');
  // The link holds every step, so opening it again gives the same memory.
  const link = new URL(page.url()).hash;
  expect(link).toMatch(/c2f0u0$/);
  await open(page, `?again${link}`);
  await expect(said).toContainText('use after free');
  await press('Gaps too small to use');
  await expect(said).toContainText('in pieces');
  await press('Calls that never stop');
  await expect(said).toContainText('stack overflow');
  await expect(page.getByRole('button', { name: '16 bytes' })).toBeDisabled();
  await press('Start again');
  await expect(page.getByRole('button', { name: '16 bytes' })).toBeEnabled();
  await press('16 bytes');
  await press('Return');
  await expect(said).toContainText('main returned');
  await expect(said).toContainText('even cake');
  await expect(page.getByRole('button', { name: '16 bytes' })).toBeDisabled();
});

test('the playground keeps the keyboard where it was', async ({ page }) => {
  await open(page, '#playground/a/night');
  await page.getByRole('button', { name: '16 bytes' }).focus();
  for (const n of [1, 2]) {
    await page.keyboard.press('Enter');
    await expect(page.locator('.memory')).toContainText(n === 1 ? 'cake, 16 bytes' : 'bowl, 16 bytes');
    await expect(page.getByRole('button', { name: '16 bytes' })).toBeFocused();
  }
});

test('a scene can be paused, moved through and slowed, and playing it again winds it back without a cut', async ({ page }) => {
  await open(page, '#key/a/night');
  const play = page.locator('#play');
  await expect(play).toHaveText('Again', { timeout: 20_000 });
  await page.locator('#time').fill('0.4');
  await expect(play).toHaveText('Play');
  await page.waitForTimeout(400);
  expect(await time(page)).toBeCloseTo(0.4, 2);
  await page.locator('#time').fill('1');
  await expect(play).toHaveText('Again');
  // Every frame from the press on: the scene must pass through its middle on the way back.
  const seen = await page.evaluate(() => new Promise<number[]>((done) => {
    const at: number[] = [], slider = document.querySelector<HTMLInputElement>('#time')!, from = performance.now();
    document.querySelector<HTMLElement>('#play')!.click();
    const look = () => {
      at.push(Number(slider.value));
      if (performance.now() - from > 700) done(at);
      else requestAnimationFrame(look);
    };
    look();
  }));
  expect(seen.some((v) => v > 0.35 && v < 0.65)).toBe(true);
  expect(Math.max(...seen.slice(1).map((v, i) => Math.abs(v - seen[i])))).toBeLessThan(0.3);
  await page.locator('#slower').click();
  await expect(page.locator('#slower')).toHaveAttribute('aria-pressed', 'true');
});

test('the size box has no blank lines during a flight', async ({ page }) => {
  await open(page, '#system/a/night');
  await expect(page.locator('#slow')).toBeVisible();
  await page.locator('.go').click();
  // Every frame until the camera lands, once the line has had time to close.
  const blank = await page.evaluate(() => new Promise<number[]>((done) => {
    const g = document.getElementById('gauge')!, css = getComputedStyle(g), from = performance.now(), seen: number[] = [];
    const look = () => {
      if (!document.getElementById('slow')!.classList.contains('ahead')) return done(seen);
      if (performance.now() - from > 700) seen.push(g.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) - document.getElementById('ruler')!.offsetHeight);
      requestAnimationFrame(look);
    };
    look();
  }));
  expect(blank.length).toBeGreaterThan(5);
  expect(Math.max(...blank)).toBeLessThan(2);
});

test('the words on the cards stay readable while the light changes', async ({ page }) => {
  await open(page, '#lens/a/night');
  await expect(page.locator('#play')).toHaveText('Again', { timeout: 25_000 });
  /** How far apart the lightest and darkest dots are in each tile of the picture. */
  const contrast = async () => {
    const shot = (await page.screenshot({ type: 'png' })).toString('base64');
    return page.evaluate(async (data) => {
      const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), c = new OffscreenCanvas(img.width, img.height).getContext('2d')!;
      c.drawImage(img, 0, 0);
      const { data: d } = c.getImageData(0, 0, img.width, img.height), size = 40, wide = Math.floor(img.width / size), tall = Math.floor(img.height / size);
      return Array.from({ length: wide * tall }, (_, n) => {
        const light: number[] = [];
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
          const i = ((Math.floor(n / wide) * size + y) * img.width + (n % wide) * size + x) * 4;
          light.push(d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1);
        }
        light.sort((a, b) => a - b);
        return light[Math.floor(light.length * 0.99)] - light[Math.floor(light.length * 0.01)];
      });
    }, shot);
  };
  const before = await contrast();
  await page.locator('#theme').click();
  await page.waitForTimeout(900);
  const during = [await contrast(), await contrast()];
  await page.waitForTimeout(2500);
  const after = await contrast();
  // Tiles with print in them in both lights. In a fade all of them go flat at once; the change passes over a few at a time.
  const print = before.flatMap((v, i) => (Math.min(v, after[i]) > 60 ? [i] : []));
  expect(print.length).toBeGreaterThan(20);
  for (const d of during) expect(print.filter((i) => d[i] < 0.5 * Math.min(before[i], after[i])).length / print.length).toBeLessThan(0.15);
});

test('the chosen depth changes the words and is remembered', async ({ page }) => {
  await open(page, '#heap/a/night');
  const words = page.locator('#caption'), curious = await words.innerText();
  await page.getByRole('button', { name: 'Simple' }).click();
  expect(await words.innerText()).not.toBe(curious);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Simple' })).toHaveAttribute('aria-pressed', 'true');
});

test('a copied link brings back the place, the moment, the view and the light', async ({ page }) => {
  await open(page, '#system/m/afternoon/t3.0/v0.30,0.10,-0.20');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'afternoon');
  await expect(page.locator('#play')).toHaveText('Play', { timeout: 20_000 });
  expect(await time(page)).toBeCloseTo(3 / 9.2, 1);
  await page.evaluate(() => (navigator.clipboard.writeText = async (t) => void (window.name = t)));
  await page.locator('#menu summary').click();
  await page.getByRole('button', { name: 'Copy a link to this view' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => new URL(window.name).hash)).toBe('#system/m/afternoon/t3.0/v0.30,0.10,-0.20');
});

test('numbers and signs start the story too, from the page and from the keyboard', async ({ page }) => {
  await open(page, '');
  await page.getByRole('button', { name: 'Numbers and signs' }).click();
  await expect(page.getByRole('button', { name: 'Letters', exact: true })).toBeFocused();
  await page.getByRole('button', { name: '7', exact: true }).click();
  await expect(page.locator('#caption :is(h1, h2)')).toHaveText('The key');
  await open(page, '#return/a/night');
  await page.keyboard.press(';');
  await expect(page.locator('#caption :is(h1, h2)')).toHaveText('The key');
  // A sign that means something in an address has to survive a reload.
  expect(new URL(page.url()).hash).toBe('#key/%3B/night');
  await page.reload();
  await expect(page.locator('#caption')).toContainText('semicolon');
});

test('the visitor can set the bits that go into the gates, and store the answer', async ({ page }) => {
  await open(page, '#gates/a/night');
  const bit = (name: string) => page.getByRole('button', { name, exact: true }), sum = page.locator('#sum');
  await expect(sum).toHaveText('1 + 1 + 0: sum 0, carry 1. The loop keeps 0.');
  // The scene closes the store wire itself at its end.
  await expect(bit('Store')).toHaveAttribute('aria-pressed', 'false');
  await bit('Carry').click();
  await expect(sum).toHaveText('1 + 1 + 1: sum 1, carry 1. The loop keeps 0.');
  await bit('Store').click();
  await expect(sum).toHaveText('1 + 1 + 1: sum 1, carry 1. The loop keeps 1.');
  // With the store wire off, the loop holds its bit whatever the sum does.
  await bit('Store').click();
  await bit('Carry').click();
  await expect(sum).toHaveText('1 + 1 + 0: sum 0, carry 1. The loop keeps 1.');
});

test('the slider works the field over the atoms', async ({ page }) => {
  await open(page, '#atoms/a/night');
  await page.locator('#volts').fill('0');
  await expect(page.locator('#reading')).toHaveText('0.00 V, off');
  await page.locator('#volts').fill('0.7');
  await expect(page.locator('#reading')).toHaveText('0.70 V, on');
});

test('going from the transistor to its atoms, nothing changes in one step', async ({ page }) => {
  await open(page, '#transistor/a/night');
  await page.locator('#volts').fill('0');
  await expect(page.locator('#reading')).toHaveText('0.00 V, off');
  const volts = page.evaluate(() => new Promise<number[]>((done) => {
    const seen: number[] = [], end = performance.now() + 2500;
    const look = () => {
      seen.push(parseFloat(document.getElementById('reading')?.textContent ?? '0'));
      if (performance.now() < end) requestAnimationFrame(look);
      else done(seen);
    };
    look();
  }));
  await page.getByRole('button', { name: /^Next/ }).click();
  const seen = await volts;
  expect(seen.at(-1)).toBeGreaterThan(0.6);
  // Even at five pictures a second it takes several of them.
  expect(Math.max(...seen.slice(1).map((v, i) => Math.abs(v - seen[i])))).toBeLessThan(0.5);
});

test('a link to a part of a scene that arrives late waits for it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const [id, name] of [['core-group', 'Group of small cores'], ['electrons', 'Electrons']]) {
    await page.goto('about:blank');
    await open(page, `#part-${id}/a/night`);
    await expect(page.locator('#caption :is(h1, h2)')).toHaveText(name);
  }
  expect(errors).toEqual([]);
});

test('sound is off until it is asked for, and then the letter has its own note', async ({ page }) => {
  await page.addInitScript(() => {
    const heard: number[] = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...when) {
      heard.push(this.frequency.value);
      start.apply(this, when);
    };
    Object.assign(window, { heard });
  });
  const heard = () => page.evaluate(() => (window as unknown as { heard: number[] }).heard.length);
  await open(page, '#return/a/night');
  expect(await heard()).toBe(0);
  await page.locator('#menu summary').click();
  await page.getByRole('button', { name: 'Turn the sound on' }).click();
  await expect(page.getByRole('button', { name: 'Turn the sound off' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('k');
  // K is ten semitones above A, which has the D below the middle of the piano.
  const own = 146.8 * 2 ** (10 / 12);
  await expect.poll(() => page.evaluate((f) => (window as unknown as { heard: number[] }).heard.some((x) => Math.abs(x - f) < 0.5), own), { timeout: 20_000 }).toBe(true);
  await page.locator('#menu summary').click();
  await page.getByRole('button', { name: 'Turn the sound off' }).click();
  await expect(page.getByRole('button', { name: 'Turn the sound on' })).toBeVisible();
});

test('autumn turns to spring, in the link and on the next visit', async ({ page }) => {
  await open(page, '#return/a/afternoon');
  await page.locator('#menu summary').click();
  await page.getByRole('button', { name: 'Make it spring' }).click();
  expect(new URL(page.url()).hash).toBe('#return/a/spring');
  await open(page, '?again');
  await page.locator('#menu summary').click();
  await expect(page.getByRole('button', { name: 'Make it autumn' })).toBeVisible();
  // A link to autumn wins over what was chosen before.
  await open(page, '?more#system/a/afternoon');
  await page.locator('#menu summary').click();
  await expect(page.getByRole('button', { name: 'Make it spring' })).toBeVisible();
});

test('the picture that is asked for first is the one that gets used', async ({ page }) => {
  // On both sides of every width at which the page changes its mind.
  for (const [width, height] of [[390, 844], [640, 900], [655, 900], [1005, 540], [1025, 540], [1120, 800], [1160, 800], [1200, 1000], [1225, 1000], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto('about:blank');
    await page.goto('./', { waitUntil: 'commit' });
    const used = page.locator('#still img');
    await used.waitFor({ state: 'attached' });
    expect(await page.locator('link[rel=preload][as=image]').getAttribute('href'), `${width} x ${height}`).toBe(await used.getAttribute('src'));
  }
});
