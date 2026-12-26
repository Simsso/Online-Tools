import { test, expect } from '@playwright/test';

test('shows float and double bits, syncs special values, flips bits @mobile', async ({ page }) => {
  await page.goto('/ieee-754-floating-point');
  await expect(page.locator('#string-output')).toHaveText('NaN');
  await page.fill('#input-float', '1');
  await expect(page.locator('#special-input-value')).toHaveValue('number');
  await expect(page.locator('#float-output .bit')).toHaveCount(32);
  await expect(page.locator('#double-output .bit')).toHaveCount(64);
  await expect(page.locator('#float-decoded')).toContainText('0x3F800000');
  await expect(page.locator('#double-decoded')).toContainText('0x3FF0000000000000');
  await expect(page.locator('#float-output .bit.exponent')).toHaveCount(8);
  await expect(page.locator('#double-output .bit.exponent')).toHaveCount(11);

  // flip the sign bit of the float
  await page.locator('#float-output .bit').first().click();
  await expect(page.locator('#input-float')).toHaveValue('-1');
  await expect(page.locator('#string-output')).toHaveText('-1');

  await page.selectOption('#special-input-value', 'negative-0');
  await expect(page.locator('#input-float')).toHaveValue('-0');
  await expect(page.locator('#double-decoded')).toContainText('0x8000000000000000');
  await page.selectOption('#special-input-value', 'positive-inf');
  await expect(page.locator('#input-float')).toHaveValue('Infinity');

  await page.fill('#input-float', '0.1');
  await expect(page.locator('#float-decoded')).toContainText('0.100000001490116119384765625');
  await page.fill('#input-float', 'abc');
  await expect(page.locator('#special-input-value')).toHaveValue('nan');
});
