import { test, expect } from '@playwright/test';

test('converts decimal to binary exactly, clears stale output, keeps history', async ({ page }) => {
  await page.goto('/decimal-to-binary-conversion');
  const input = page.locator('#user-input-number');
  await expect(input).toBeFocused();
  await input.fill('42');
  await expect(page.locator('#binary-output')).toHaveText('101010');
  await page.click('#add-to-history');
  await expect(page.locator('.history tbody tr td')).toHaveText(['42', '101010']);
  await input.fill('abc');
  await expect(page.locator('#binary-output')).toHaveText('');
  await expect(page.locator('#add-to-history')).toBeDisabled();
  await input.fill('0.1');
  await expect(page.locator('#binary-output')).toHaveText(/^0\.0001100110011.*…$/);
  await expect(page.locator('#inexact-msg')).toBeVisible();
  await input.fill('18446744073709551617');
  await expect(page.locator('#binary-output')).toHaveText('1' + '0'.repeat(63) + '1');
});
