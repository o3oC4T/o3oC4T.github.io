const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const base = process.argv[2] || 'http://127.0.0.1:4173';

(async () => {
  const { cards, detailCopy, ctf, ctfActivities, rubiya, team, honors, education } = await import('../docs/content.js');
  const { getResumeData } = await import('../docs/resume.js');
  const recordsByCard = [[], ctf, rubiya, team, honors, education];
  await fs.mkdir('test-results', { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const errors = [], failedResponses = [];
  try {
    for (const width of [1280, 768, 390, 320]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', isMobile: width <= 760, hasTouch: width <= 760 });
      page.setDefaultTimeout(15000);
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => { if (response.status() >= 400) failedResponses.push(response.url()); });
      // Isolate detail rendering from slow software WebGL. The full browser
      // suite separately verifies real card flights and return animations.
      await page.route('**/assets/archive-scene.js*', route => route.fulfill({ contentType: 'text/javascript', body: 'export function createProjectBox(box, controls) { const state = controls.getState(); controls.registerSelect(index => state.onOpen(index)); state.onReady(); return () => {}; }' }));
      await page.goto(base);
      await page.waitForFunction(() => !document.querySelector('.portfolio-loader'));
      for (let index = 0; index < cards.length; index++) {
        const card = cards[index];
        if (width <= 760) {
          await page.getByRole('button', { name: `Select ${card.label}`, exact: true }).click();
          await page.getByRole('button', { name: `View ${card.label}`, exact: true }).click();
        } else {
          await page.getByRole('button', { name: `Open ${card.label}`, exact: true }).focus();
          await page.keyboard.press('Enter');
        }
        const dialog = page.locator('dialog[open]');
        await dialog.waitFor();
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await page.locator('#dialog-title').textContent(), card.label);
        assert.equal(await page.locator('.terminal-lead').textContent(), detailCopy[card.id].subtitle);
        assert.equal(await page.locator('.terminal-description').textContent(), detailCopy[card.id].description);
        assert.ok((await page.locator('.terminal-command').textContent()).includes(`./${card.id}`));
        assert.equal(await page.locator('.terminal-host').textContent(), 'Yeong@C4T');
        assert.equal(await page.locator('.terminal-status-host').textContent(), '[Yeong@C4T]');
        assert.equal(await dialog.locator('.terminal-avatar canvas').count(), 1);
        assert.equal(await dialog.locator('.chip-switch button').count(), cards.length);
        assert.equal(await dialog.locator('.chip-switch [aria-current]').getAttribute('aria-label'), card.label);
        assert.equal(await dialog.locator('.hologram .holo-object').count(), 1);
        assert.ok(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1), `${card.label} overflow at ${width}px`);
        assert.ok(await page.locator('.terminal-title-art').evaluate(element => {
          const art = element.getBoundingClientRect(), bounds = element.parentElement.getBoundingClientRect();
          return art.width > 0 && art.left >= bounds.left - 1 && art.right <= bounds.right + 1;
        }));
        assert.equal(await page.locator('.terminal-cursor').evaluate(element => getComputedStyle(element).animationName), 'none');
        const expectedRows = recordsByCard[index].length;
        assert.equal(await page.locator('.terminal-history-row').count(), expectedRows);
        const detailText = await dialog.innerText();
        for (const record of recordsByCard[index]) {
          for (const value of [record.name, record.result, record.note, record.school, record.course].filter(Boolean)) assert.ok(detailText.includes(value), value);
        }
        if (card.id === 'ctf') {
          assert.equal(await page.locator('.terminal-work').count(), ctfActivities.length);
          for (const activity of ctfActivities) {
            for (const value of [activity.name, activity.role, activity.note, ...(activity.clubs || [])].filter(Boolean)) assert.ok(detailText.includes(value), value);
          }
        }
        if (width === 1280 || width === 390) await page.screenshot({ path: `test-results/detail-${card.id}-${width}.png` });
        if (index >= 1 && index <= 4) {
          const expected = recordsByCard[index].filter(record => index === 2 || index === 3
            ? ['1st place', '2nd place', '3rd place'].some(rank => record.result.split(' · ').includes(rank))
            : record.featured);
          const toggle = dialog.locator('[data-results="selected"]');
          await toggle.click();
          assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
          assert.deepEqual(await dialog.locator('.terminal-history-row:visible h3').allTextContents(), expected.map(record => record.name));
          await dialog.locator('[data-results="all"]').click();
          assert.equal(await dialog.locator('.terminal-history-row:visible').count(), expectedRows);
        }
        await dialog.evaluate(element => { element.scrollTop = element.scrollHeight; });
        await page.waitForFunction(() => document.querySelector('.terminal-percent').textContent === '100%');
        await page.locator('.terminal-navigation [data-open]').last().click();
        assert.equal(await page.locator('#dialog-title').textContent(), cards[(index + 1) % 6].label);
        assert.equal(await dialog.evaluate(element => element.scrollTop), 0);
        const other = cards[(index + 4) % cards.length];
        await dialog.locator('.chip-switch').getByRole('button', { name: other.label, exact: true }).click();
        assert.equal(await page.locator('#dialog-title').textContent(), other.label);
        assert.equal(await dialog.locator('.chip-switch [aria-current]').getAttribute('aria-label'), other.label);
        await page.getByRole('button', { name: 'Close project', exact: true }).click();
        assert.equal(await page.locator('dialog[open]').count(), 0);
        // The native close event restores focus asynchronously. Wait for the
        // return lifecycle before directing keyboard input to the next card.
        await page.waitForFunction(() => document.querySelector('.archive-page').dataset.homeIdle === 'true');
      }
      await page.getByRole('button', { name: 'Résumé', exact: true }).click();
      assert.equal(await page.locator('.terminal-title-art').count(), 0);
      assert.ok((await page.locator('dialog').innerText()).includes('공동 제1저자'));
      const resumeText = await page.locator('.resume-sheet').innerText();
      const resume = getResumeData('ko');
      for (const record of resume.achievements) {
        for (const value of [record.name, record.result, record.note].filter(Boolean)) assert.ok(resumeText.includes(value), value);
      }
      for (const activity of resume.activities) assert.ok(resumeText.includes(activity.name));
      assert.equal(await page.locator('.resume-roles > div').count(), 5);
      assert.ok(await page.locator('dialog').evaluate(element => element.scrollWidth <= element.clientWidth + 1), `Résumé overflow at ${width}px`);
      await page.emulateMedia({ media: 'print' });
      assert.ok(await page.locator('.resume-sheet').isVisible());
      assert.ok((await page.locator('.resume-sheet').innerText()).includes('한국정보보호협회장상'));
      await page.emulateMedia({ media: 'screen' });
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.querySelector('.archive-page').dataset.homeIdle === 'true');
      assert.ok((await page.locator('#about-scene').textContent()).includes('대학 해킹 동아리 연합 KHCA의 리더'));
      if (width <= 760) {
        await page.getByRole('button', { name: 'About me', exact: true }).click();
        assert.ok((await page.locator('dialog').innerText()).includes('대학 해킹 동아리 연합 KHCA의 리더'));
        assert.ok(await page.locator('dialog').evaluate(element => element.scrollWidth <= element.clientWidth + 1), `About overflow at ${width}px`);
        await page.keyboard.press('Escape');
      }
      await page.close();
      console.log(`All six detail pages: ${width}px, content, overflow, navigation, progress and résumé isolation passed.`);
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(failedResponses, []);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
