import { test, expect } from '@playwright/test';

test('decodes live, keeps unknown input as text @mobile', async ({ page }) => {
  await page.goto('/morse-code-to-text');
  await expect(page.locator('#morse-input')).toBeFocused();
  await page.fill('#morse-input', '... --- ... / .... ..');
  await expect(page.locator('#text-output')).toHaveText('sos hi');
  await page.fill('#morse-input', '<img src=x onerror=alert(1)>');
  await expect(page.locator('#text-output img')).toHaveCount(0);
  await expect(page.locator('#text-output')).toHaveText('<imgsrc=xonerror=alert(1)>'); // spaces separate letters, as in the original
});

test('touch buttons insert symbols', async ({ page }) => {
  await page.goto('/morse-code-to-text');
  await page.click('#insert-dot');
  await page.click('#insert-dash');
  await page.click('#insert-word');
  await page.click('#insert-dash');
  await expect(page.locator('#morse-input')).toHaveValue('.- / -');
  await expect(page.locator('#text-output')).toHaveText('a t');
});
