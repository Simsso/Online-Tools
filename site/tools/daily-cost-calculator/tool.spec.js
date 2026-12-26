import { test, expect } from '@playwright/test';

test('examples and breakdown @mobile', async ({ page }) => {
  await page.goto('/daily-cost-calculator');
  await page.click('#show-example-mac');
  await expect(page.locator('#input-lifetime')).toHaveValue('4');
  await expect(page.locator('#input-onetime')).toHaveValue('2799');
  await expect(page.locator('#output-daily')).toHaveText('1.92 $ / € / …'); // 2799 / 4 / 365
  await page.click('#show-example-house');
  await expect(page.locator('#output-daily')).toHaveText('60.27 $ / € / …'); // (800000 + 500·12·50) / 50 / 365
  await expect(page.locator('#out-month')).toHaveText('1,833.33');
  await expect(page.locator('#out-total')).toHaveText('1,100,000.00');
  await page.click('#show-example-shoes');
  await expect(page.locator('#output-daily')).toHaveText('0.19 $ / € / …');
});

test('monthly only, decimals and validation', async ({ page }) => {
  await page.goto('/daily-cost-calculator');
  await page.fill('#input-monthly', '30.5');
  await expect(page.locator('#error-msg')).toContainText('lifetime');
  await page.fill('#input-lifetime', '1');
  await expect(page.locator('#output-daily')).toHaveText('1.00 $ / € / …');
  await page.fill('#input-onetime', '99.99');
  await expect(page.locator('#out-total')).toHaveText('465.99');
  await page.fill('#input-annual', 'x');
  await expect(page.locator('#error-msg')).toContainText('numbers');
});
