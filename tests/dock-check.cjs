const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const url = process.argv[2] || pathToFileURL('test-results/C4T-Dock.html').href;

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const errors = [];
  try {
    for (const mobile of [false, true]) {
      const page = await browser.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1260, height: 810 },
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: 'no-preference',
      });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('requestfailed', (req) => errors.push(req.url().slice(0, 100)));
      if (url.startsWith('file:')) await page.context().setOffline(true);
      await page.goto(url);
      await page.waitForFunction(() => !document.querySelector('.portfolio-loader'));
      await page.evaluate(() => {
        window.phases = [];
        const box = document.querySelector('.project-box');
        new MutationObserver(() => {
          const { dockPhase } = box.dataset;
          if (dockPhase && window.phases.at(-1) !== dockPhase) window.phases.push(dockPhase);
        }).observe(box, { attributes: true, attributeFilter: ['data-dock-phase'] });
      });
      const index = mobile ? 4 : 0;
      const button = page.locator('.box-keyboard button').nth(index);
      const target = await button.boundingBox();
      const x = target.x + target.width / 2,
        y = target.y + target.height / 2;
      if (mobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await page.waitForSelector('[data-dock-phase="align"]');
      // Attempt a second selection during the transfer.
      await page.evaluate(() => document.querySelector('[data-select="2"]').click());
      await page.waitForSelector('dialog[open]');
      assert.equal(await page.locator('#dialog-title').innerText(), mobile ? 'Honors' : 'Research');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('[data-flight]'));
      assert.deepEqual(await page.evaluate(() => window.phases), [
        'lift',
        'align',
        'insert',
        'read',
        'eject',
      ]);
      if (mobile) assert.equal(await page.locator('.picker-count').innerText(), '05 / 06');
      assert.equal(await page.locator('dialog[open]').count(), 0);
      console.log(mobile ? 'Touch' : 'Mouse', 'lift, align, insert, read, open and eject passed.');
      await page.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
