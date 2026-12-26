import { test, expect } from '@playwright/test';

test('translates live, keeps HTML as text, can play @mobile', async ({ page }) => {
  await page.goto('/text-to-morse-code');
  await expect(page.locator('#text-input')).toBeFocused();
  await page.fill('#text-input', 'SOS hi');
  await expect(page.locator('#morse-output')).toHaveText('... --- ... / .... ..');
  await expect(page.locator('#play-btn')).toBeEnabled();
  await page.fill('#text-input', 'a<b>');
  await expect(page.locator('#morse-output')).toHaveText('.- < -... >');
  await expect(page.locator('#morse-output b')).toHaveCount(0);
  await expect(page.locator('#unsupported')).toContainText('"<"');
  await page.fill('#text-input', 'e');
  await page.click('#play-btn');
  await expect(page.locator('#play-btn')).toHaveText('■ Stop');
  await expect(page.locator('#play-btn')).toHaveText('▶ Play', { timeout: 5000 });
});
