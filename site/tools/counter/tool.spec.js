import { test, expect } from '@playwright/test';

test('buttons, no negatives, space hotkey and persistence @mobile', async ({ page }) => {
  await page.goto('/counter');
  const out = page.locator('#counter-output');
  await expect(out).toHaveText('0');
  await expect(page.locator('#decrement-btn')).toBeDisabled();
  await page.click('#increment-btn');
  await page.click('#increment-btn');
  await expect(out).toHaveText('2');
  await page.click('#decrement-btn');
  await expect(out).toHaveText('1');
  // space with no control focused
  await page.evaluate(() => document.activeElement.blur());
  const scrollBefore = await page.evaluate(() => scrollY);
  await page.keyboard.press('Space');
  await expect(out).toHaveText('2');
  expect(await page.evaluate(() => scrollY)).toBe(scrollBefore);
  // space on a focused button only clicks that button (no double count)
  await page.focus('#increment-btn');
  await page.keyboard.press('Space');
  await expect(out).toHaveText('3');
  await page.reload();
  await expect(out).toHaveText('3');
  await page.click('#reset-btn');
  await expect(out).toHaveText('0');
  await expect(page.locator('#reset-btn')).toBeDisabled();
});
