// Takes the pictures for the version without 3D. Run `npm run dev -- --port 5199` first, then `node scripts/stills.mjs`.
import { chromium } from '@playwright/test';

const WHEN = { desk: 1, key: 4, computer: 3, system: 9, processor: 8, transistor: 13, heap: 14, lens: 9, cells: 4.6, pixel: 3, return: 3 };
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
await Promise.all(['night', 'afternoon'].map(async (theme) => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
  // Without its web socket the dev server cannot reload the page between pictures.
  await page.routeWebSocket(/./, () => {});
  await page.goto(`http://localhost:5199/#desk/a/${theme}`);
  await page.waitForSelector('html[data-ready]');
  // Two pages share the graphics chip here, so do not let the site lower its own quality.
  await page.evaluate(() => {
    const { stage } = window.director;
    stage.soften = () => {};
    stage.quality.fine = true;
  });
  await page.addStyleTag({ content: '#caption, header, #gauge, #labels { display: none !important }' });
  await page.waitForTimeout(4000);
  for (const [stop, time] of Object.entries(WHEN)) {
    await page.evaluate(([stop, time]) => {
      const { director, travel } = window;
      if (stop === 'key') window.begin('a');
      travel(['desk', 'key', 'computer', 'system', 'processor', 'transistor', 'heap', 'lens', 'cells', 'pixel', 'return'].indexOf(stop), true);
      for (let i = 0; i < 40; i++) director.frame(0.05);
      director.time = time;
    }, [stop, time]);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `public/stills/${stop}-${theme}.jpg`, type: 'jpeg', quality: 82 });
  }
}));
await browser.close();
