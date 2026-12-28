import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page, link: string) => {
  await page.goto(`./${link}`);
  await page.waitForSelector('html[data-complete]', { state: 'attached' });
};
const title = (page: Page) => page.locator('#caption :is(h1, h2)');
const tag = (page: Page, name: string) => page.locator('#labels .tag:not(.gone)', { hasText: new RegExp(`^${name}$`) });

for (const half of [0, 1]) test(`every part opens, names itself and shows something, half ${half + 1}`, async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // A smaller window draws faster, and nothing here depends on its size.
  if (page.viewportSize()!.width > 1000) await page.setViewportSize({ width: 1000, height: 640 });
  await open(page, '#apart/a/night');
  const names = await page.locator('#caption .list button').allTextContents();
  expect(names.length).toBeGreaterThan(40);
  for (const name of names.filter((_, i) => i % 2 === half)) {
    await page.locator('#caption .list').getByRole('button', { name, exact: true }).click();
    await expect(title(page)).toHaveText(name);
    await expect(page.locator('#labels .tag:not(.gone)').first()).toBeVisible();
    await page.getByRole('button', { name: 'Every part' }).click();
    await expect(title(page)).toHaveText('Everything inside');
  }
  expect(errors).toEqual([]);
});

test('a part comes out, turns and goes back', async ({ page }) => {
  await open(page, '#part-memory-stick/a/night');
  await page.getByRole('button', { name: 'Take it out' }).click();
  await expect(page.getByRole('button', { name: 'Put it back' })).toBeFocused();
  await expect(page.locator('#caption')).toContainText('The computer would not start');
  const name = tag(page, 'Memory stick');
  await expect(name).toBeVisible();
  // Everything else is out of the way of the piece that is held.
  await expect(page.locator('#labels .tag:not(.gone)')).toHaveCount(1);
  await page.getByRole('button', { name: 'Put it back' }).click();
  await expect(tag(page, 'Processor')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Take it out' })).toBeVisible();
});

test('scrolling goes into the part under the pointer, back out, and can change its mind', async ({ page }) => {
  await open(page, '#part-desk/a/night');
  const dot = async () => {
    // The camera has arrived and stayed: no flight was about to start.
    await expect(async () => {
      for (let i = 0; i < 4; i++) {
        await expect(page.locator('#slow')).not.toHaveClass(/ahead/, { timeout: 100 });
        await expect(tag(page, 'Keyboard')).toBeVisible({ timeout: 100 });
        await page.waitForTimeout(150);
      }
    }).toPass();
    // Names and dots are in the same order. Both are read in one go, because a name can fade between two readings.
    return page.evaluate(() => {
      const at = [...document.querySelectorAll('#labels .tag:not(.gone)')].findIndex((t) => t.textContent === 'Keyboard');
      const dot = document.querySelectorAll('#labels circle:not(.gone)')[at];
      return [Number(dot.getAttribute('cx')), Number(dot.getAttribute('cy'))] as [number, number];
    });
  };
  const roll = async (by: number, until: string, pause = 20) => {
    for (let i = 0; i < 80 && (await title(page).textContent()) !== until; i++) {
      await page.mouse.wheel(0, by);
      await page.waitForTimeout(pause);
    }
    await expect(title(page)).toHaveText(until);
  };
  const [x, y] = await dot();
  await page.mouse.move(x, y);
  // Slowly: the picture moves under the pointer meanwhile, and it still goes where the pointer was.
  await roll(-30, 'Keyboard', 550);
  // Hardly under way, then back: the desk is still there.
  await roll(50, 'The desk');
  await expect(tag(page, 'Mouse')).toBeVisible();
  // Let go on the way, and it arrives by itself.
  await page.mouse.move(...(await dot()));
  await roll(-50, 'Keyboard');
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -50);
  await expect(tag(page, 'Keyboard')).toBeVisible();
  await expect(title(page)).toHaveText('Keyboard');
  await page.waitForTimeout(600);
  await roll(50, 'The desk');
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, 50);
  await expect(tag(page, 'Mouse')).toBeVisible();
});

test('the Software Lens names what is kept in each part', async ({ page }) => {
  await open(page, '#part-motherboard/a/afternoon');
  await expect(tag(page, 'Processor')).toBeVisible();
  await page.getByRole('button', { name: 'Software Lens' }).click();
  await expect(tag(page, 'Programs taking turns')).toBeVisible();
  await page.getByRole('button', { name: 'Every part' }).click();
  // From something in the software to the part that holds it.
  await page.locator('#caption').getByRole('button', { name: 'Files and apps' }).click();
  await expect(title(page)).toHaveText('Solid-state drive');
  await page.getByRole('button', { name: 'Software Lens' }).click();
  await expect(tag(page, 'Flash chip')).toBeVisible();
});

test('the part that was asked for has its name in the picture', async ({ page }) => {
  for (const [id, name] of [['firmware', 'Firmware chip'], ['inductor', 'Inductor'], ['socket', 'Processor socket']]) {
    await open(page, `#part-${id}/a/night`);
    await expect(page.locator('#labels .tag[aria-pressed="true"]')).toHaveText(name);
  }
});

test('buttons that stand together keep some space between them', async ({ page }) => {
  await open(page, '#part-keyboard/a/night');
  await page.getByRole('button', { name: 'Expert' }).click();
  const [every, sources] = [await page.locator('#caption').getByRole('button', { name: 'Every part' }).boundingBox(), await page.getByRole('button', { name: 'Sources for this part' }).boundingBox()];
  expect(sources!.x > every!.x + every!.width + 10 || sources!.y >= every!.y + every!.height).toBe(true);
  // Wide enough for the two ways on to stand side by side.
  await page.setViewportSize({ width: 768, height: 1024 });
  await open(page, '#desk/a/night');
  const [apart, play] = [await page.getByRole('button', { name: 'Take the computer apart yourself' }).boundingBox(), await page.getByRole('button', { name: 'Play with the stack and the heap' }).boundingBox()];
  expect(play!.x > apart!.x + apart!.width + 10 || play!.y >= apart!.y + apart!.height).toBe(true);
});

test('the chosen name stays readable under the pointer', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a finger does not hover');
  await open(page, '#part-memory-stick/a/night');
  const name = tag(page, 'Memory stick');
  await expect(name).toHaveAttribute('aria-pressed', 'true');
  const ink = () => name.evaluate((e) => getComputedStyle(e).color);
  const before = await ink();
  await name.hover({ force: true });
  expect(await ink()).toBe(before);
});

test('the search goes to parts and to places in the story', async ({ page }) => {
  await open(page, '#part-case/a/night');
  await page.keyboard.press('/');
  await expect(page.locator('#find')).toBeFocused();
  await page.keyboard.type('bios');
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('Firmware chip');
  await page.keyboard.press('/');
  await page.keyboard.type('leak');
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('The stack and the heap');
  await page.keyboard.press('/');
  await page.keyboard.type('qqq');
  await expect(page.locator('.found')).toContainText('Nothing here');
});

test('the computer comes apart and goes back together, and the page can be left with the Back button', async ({ page }) => {
  await open(page, '#part-case/a/night');
  await page.getByRole('button', { name: 'Take it all apart' }).click();
  await expect(tag(page, 'Fans')).toBeVisible();
  await page.goBack();
  await expect(title(page)).toHaveText('Computer');
  await page.getByRole('button', { name: 'Take it all apart' }).click();
  await page.getByRole('button', { name: 'Put it back together' }).click();
  await expect(tag(page, 'Graphics card')).toBeVisible();
});
