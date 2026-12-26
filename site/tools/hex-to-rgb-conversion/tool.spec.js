import { test, expect } from '@playwright/test';

test('converts HEX to RGB, shows preview and history', async ({ page }) => {
  await page.goto('/hex-to-rgb-conversion');
  const input = page.locator('#hex-input');
  await expect(input).toBeFocused();
  await input.fill('03f');
  await expect(page.locator('#rgb-output')).toHaveText('rgb(0, 51, 255)');
  await expect(page.locator('#color-preview')).toHaveCSS('background-color', 'rgb(0, 51, 255)');
  await page.click('#add-to-history');
  await expect(page.locator('.history tbody tr')).toHaveCount(1);
  await expect(page.locator('.history tbody td').nth(1)).toHaveText('#0033FF');
  await input.fill('xyz');
  await expect(page.locator('#rgb-output')).toHaveText('');
  await expect(page.locator('#add-to-history')).toBeDisabled();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
});
