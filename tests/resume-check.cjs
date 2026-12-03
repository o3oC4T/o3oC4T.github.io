const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const base = process.argv[2] || 'http://127.0.0.1:4173';

(async () => {
  const { getResumeData } = await import('../docs/resume.js');
  await fs.mkdir('test-results', { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const errors = [], failedResponses = [];
  try {
    for (const width of [1280, 768, 390, 320]) {
      const mobile = width <= 760;
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', isMobile: mobile, hasTouch: mobile });
      page.setDefaultTimeout(15000);
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => { if (response.status() >= 400) failedResponses.push(response.url()); });
      await page.route('**/assets/archive-scene.js*', route => route.fulfill({ contentType: 'text/javascript', body: 'export function createProjectBox(box, controls) { const state = controls.getState(); controls.registerSelect(index => state.onOpen(index)); state.onReady(); return () => {}; }' }));
      await page.goto(base);
      await page.waitForFunction(() => !document.querySelector('.portfolio-loader'));
      const originalTitle = await page.title();
      await page.getByRole('button', { name: 'Résumé', exact: true }).click();
      for (const language of ['ko', 'en']) {
        const data = getResumeData(language);
        if (language === 'en') await page.getByRole('button', { name: 'English', exact: true }).click();
        const dialog = page.locator('dialog[open]'), sheet = page.locator('.resume-sheet');
        assert.equal(await dialog.getAttribute('lang'), language);
        assert.equal(await sheet.getAttribute('lang'), language);
        assert.equal(await page.locator('.resume-language [aria-pressed="true"]').getAttribute('data-resume-language'), language);
        assert.equal(await page.locator('.resume-language [aria-pressed="true"]').count(), 1);
        if (language === 'en') assert.equal(await page.evaluate(() => document.activeElement.dataset.resumeLanguage), 'en', 'Switching language retains keyboard focus');
        assert.equal(await page.locator('.resume-paper').count(), 2);
        assert.equal(await page.locator('.resume-sheet .record-list > li').count(), data.achievements.length);
        assert.equal(await page.locator('.resume-roles > div').count(), 5);
        assert.equal(await page.locator('.resume-sheet .education-list > li').count(), 9);
        const text = await sheet.innerText();
        for (const paper of data.papers) for (const value of [paper.title, paper.role, paper.poster]) assert.ok(text.includes(value), value);
        for (const record of data.achievements) for (const value of [record.name, record.result, record.note].filter(Boolean)) assert.ok(text.includes(value), value);
        for (const activity of data.activities) for (const value of [activity.name, activity.role, activity.note].filter(Boolean)) assert.ok(text.includes(value), value);
        for (const entry of data.education) for (const value of [entry.school, entry.course, entry.period]) assert.ok(text.includes(value), value);
        assert.ok(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1), `${language} résumé overflow at ${width}px`);
        if (width === 1280 || width === 390) await page.screenshot({ path: `test-results/resume-${language}-${width}.png` });
        await page.evaluate(() => {
          window.__printCalls = 0;
          window.print = () => {
            window.__printCalls++;
            window.dispatchEvent(new Event('beforeprint'));
            window.__printTitle = document.title;
            window.dispatchEvent(new Event('afterprint'));
          };
        });
        await page.getByRole('button', { name: data.copy.print, exact: true }).click();
        assert.equal(await page.evaluate(() => window.__printCalls), 1);
        assert.equal(await page.evaluate(() => window.__printTitle), data.copy.printTitle);
        assert.equal(await page.title(), originalTitle);
        await page.emulateMedia({ media: 'print' });
        assert.ok(await page.locator('.resume-actions').isHidden(), 'Language/print controls do not appear on paper');
        assert.ok(await sheet.isVisible());
        assert.equal(await sheet.getAttribute('lang'), language);
        assert.equal(await page.locator('.resume-sheet').count(), 1, 'Only the selected version is printed');
        if (width === 1280) {
          const path = `test-results/resume-${language}.pdf`;
          await page.pdf({ path, format: 'A4', preferCSSPageSize: true });
          assert.equal((await fs.readFile(path)).subarray(0, 5).toString(), '%PDF-');
        }
        await page.emulateMedia({ media: 'screen' });
        assert.equal(await page.title(), originalTitle);
      }
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.querySelector('.archive-page').dataset.homeIdle === 'true');
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Résumé', 'Closing returns to the original opener');
      await page.getByRole('button', { name: 'Résumé', exact: true }).click();
      assert.equal(await page.locator('dialog').getAttribute('lang'), 'en', 'Reopening remembers the session choice');
      await page.getByRole('button', { name: '한국어', exact: true }).focus();
      await page.keyboard.press('Space');
      assert.equal(await page.locator('dialog').getAttribute('lang'), 'ko');
      assert.equal(await page.evaluate(() => document.activeElement.dataset.resumeLanguage), 'ko');
      await page.getByRole('button', { name: 'English', exact: true }).click();
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.querySelector('.archive-page').dataset.homeIdle === 'true');
      await page.getByRole('button', { name: 'Let’s talk', exact: true }).click();
      assert.equal(await page.locator('dialog').getAttribute('lang'), null, 'English résumé does not change other dialogs');
      assert.equal(await page.locator('html').getAttribute('lang'), 'ko');
      assert.equal(await page.title(), originalTitle);
      await page.keyboard.press('Escape');
      await page.reload();
      await page.waitForFunction(() => !document.querySelector('.portfolio-loader'));
      await page.getByRole('button', { name: 'Résumé', exact: true }).click();
      assert.equal(await page.locator('dialog').getAttribute('lang'), 'ko', 'A new page starts in Korean');
      await page.close();
      console.log(`${width}px: both résumé languages, shared records, focus, print/PDF, session choice and isolation passed.`);
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(failedResponses, []);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
