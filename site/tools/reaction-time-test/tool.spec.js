import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0; // shortest wait (1.5 s)
    if (!localStorage.getItem('reaction-time:settings')) localStorage.setItem('reaction-time:settings', JSON.stringify({ trials: 2 }));
  });
});

test('full round, too early, summary and personal best @mobile', async ({ page }) => {
  await page.goto('/reaction-time-test');
  const pad = page.locator('#rt-pad');
  await expect(pad).toHaveAttribute('data-state', 'idle');
  await expect(page.locator('#rt-trials li')).toHaveCount(2);

  await pad.click();
  await expect(pad).toHaveAttribute('data-state', 'waiting');
  await pad.click(); // too early
  await expect(pad).toHaveAttribute('data-state', 'early');
  await expect(page.locator('#rt-big')).toHaveText('Too early');
  await page.waitForTimeout(1700);
  await expect(pad).toHaveAttribute('data-state', 'early'); // the cancelled signal never shows

  await pad.click(); // retry
  await expect(pad).toHaveAttribute('data-state', 'go', { timeout: 3000 });
  await pad.click();
  await expect(pad).toHaveAttribute('data-state', 'result');
  await expect(page.locator('#rt-big')).toHaveText(/^\d+ ms$/);
  await expect(page.locator('#rt-trials li:not(.pending)')).toHaveCount(1);
  await expect(page.locator('#rt-summary')).toBeHidden();

  await pad.click();
  await expect(pad).toHaveAttribute('data-state', 'go', { timeout: 3000 });
  await pad.click();
  await expect(pad).toHaveAttribute('data-state', 'done');
  await expect(page.locator('#rt-summary')).toBeVisible();
  await expect(page.locator('#out-mean')).toHaveText(/^\d+ ms$/);
  await expect(page.locator('#rt-chart rect')).toHaveCount(2);
  await expect(page.locator('#best-average')).toHaveText(/^\d+ ms$/);

  await page.reload();
  await expect(page.locator('#best-average')).toHaveText(/^\d+ ms$/);
  await page.click('#reset-bests');
  await expect(page.locator('#best-average')).toHaveText('–');
});

test('keyboard: Space starts and records', async ({ page }) => {
  await page.goto('/reaction-time-test');
  const pad = page.locator('#rt-pad');
  await page.keyboard.press('Space');
  await expect(pad).toHaveAttribute('data-state', 'waiting');
  await expect(pad).toHaveAttribute('data-state', 'go', { timeout: 3000 });
  await page.keyboard.press('Space');
  await expect(pad).toHaveAttribute('data-state', 'result');
  // Space in a settings field does not trigger the test
  await page.fill('#trials', '3');
  await page.locator('#trials').press('Space');
  await expect(pad).toHaveAttribute('data-state', 'idle');
  await expect(page.locator('#rt-trials li')).toHaveCount(3);
});

test('sound mode keeps the pad neutral while waiting', async ({ page }) => {
  await page.goto('/reaction-time-test');
  await page.click('[data-cue="audio"]');
  const pad = page.locator('#rt-pad');
  await pad.click();
  await expect(page.locator('#rt-big')).toHaveText('Listen…');
  await page.waitForTimeout(1700);
  await expect(page.locator('#rt-big')).toHaveText('Listen…'); // no visual change at the beep
  await pad.click();
  await expect(pad).toHaveAttribute('data-state', 'result');
});
