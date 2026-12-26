import { test, expect } from '@playwright/test';

test('converts binary to decimal exactly, validates, keeps history', async ({ page }) => {
  await page.goto('/binary-to-decimal-conversion');
  const input = page.locator('#user-input-number');
  await expect(input).toBeFocused();
  await input.fill('101010');
  await expect(page.locator('#decimal-output')).toHaveText('42');
  await page.click('#add-to-history');
  await input.fill('1'.repeat(70));
  await expect(page.locator('#decimal-output')).toHaveText((2n ** 70n - 1n).toString());
  await input.press('Enter');
  await expect(page.locator('.history tbody tr')).toHaveCount(2);
  await expect(page.locator('.history tbody tr').last().locator('td')).toHaveText(['101010', '42']);
  await input.fill('123');
  await expect(page.locator('#decimal-output')).toHaveText('');
  await expect(page.locator('#error-msg')).toBeVisible();
  await expect(page.locator('#add-to-history')).toBeDisabled();
  await page.reload();
  await expect(page.locator('.history tbody tr')).toHaveCount(2);
});
