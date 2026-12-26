import { test, expect } from '@playwright/test';

test('example interpolates, evaluates and survives reload via URL @mobile', async ({ page }) => {
  await page.goto('/linear-interpolation');
  await page.click('#show-example');
  await expect(page.locator('#output')).toBeVisible();
  await expect(page.locator('#equation-output mjx-container')).toBeVisible();
  await expect(page.locator('#visualization svg').first()).toBeVisible();
  await page.fill('#input-x', '3');
  await expect(page.locator('#y-value-output mjx-container')).toBeVisible();
  await expect(page.locator('#latex-output')).toHaveValue(/\\addplot \[domain=1:5\]/);
  await page.reload();
  await expect(page.locator('#points-input')).toHaveValue(/^-1.5 -1.2\n-0.2 0/);
  await expect(page.locator('#output')).toBeVisible();
});

test('shows parse and duplicate errors', async ({ page }) => {
  await page.goto('/linear-interpolation');
  await page.fill('#points-input', '1 2\nfoo');
  await page.click('#interpolate');
  await expect(page.locator('#error-msg')).toContainText('could not be parsed');
  await page.fill('#points-input', '1 2\n1 3');
  await page.click('#interpolate');
  await expect(page.locator('#error-msg')).toContainText('same x-value');
  await page.fill('#points-input', '1 2');
  await page.click('#interpolate');
  await expect(page.locator('#error-msg')).toContainText('Not enough points');
});
