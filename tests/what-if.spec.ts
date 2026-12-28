import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page, link: string) => {
  await page.goto(`./${link}`);
  await page.waitForSelector('html[data-complete]', { state: 'attached' });
};
const said = (page: Page) => page.locator('.said');

test('a bigger cache makes the order of the work stop mattering', async ({ page }) => {
  await open(page, '#cache/a/night');
  await expect(said(page)).toContainText('8,960 ns: 7 times as long');
  await page.getByRole('button', { name: '8 lines' }).click();
  await expect(said(page)).toContainText('Both take 1,232 ns');
  await page.reload();
  await expect(said(page)).toContainText('Both take 1,232 ns');
});

test('pulling the plug after “saved” loses the note, unless the app waited for the drive', async ({ page }) => {
  await open(page, '#save/a/night');
  await expect(said(page)).toContainText('nowhere else yet', { timeout: 20_000 });
  await page.getByRole('button', { name: 'Pull the plug now' }).click();
  await expect(said(page)).toContainText('The power is gone');
  await expect(said(page)).toContainText('The old version is back. The app had said', { timeout: 20_000 });
  await page.getByRole('button', { name: 'when the drive has it' }).click();
  await expect(said(page)).toContainText('Saved, and safe', { timeout: 20_000 });
  await page.getByRole('button', { name: 'Pull the plug now' }).click();
  await expect(said(page)).toContainText('The new version is back', { timeout: 20_000 });
});

test('programs share the cores, and a key press goes to the front of the queue', async ({ page }) => {
  await open(page, '#turns/a/night');
  await expect(said(page)).toContainText('12 programs share 4 cores. Each runs 33% of the time.');
  await page.getByRole('button', { name: '1', exact: true }).click();
  await expect(said(page)).toContainText('12 programs share one core. Each runs 8% of the time.');
  await page.getByRole('button', { name: 'Press a key' }).click();
  await expect(said(page)).toContainText('got the very next turn', { timeout: 20_000 });
  await page.getByRole('button', { name: '8', exact: true }).click();
  await page.locator('#busy').fill('5');
  await expect(said(page)).toContainText('5 programs have work to do, so each has a core to itself, and the other cores rest.');
});
