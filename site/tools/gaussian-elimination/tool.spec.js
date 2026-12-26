import { test, expect } from '@playwright/test';

test('example solves to the identity plus solution column @mobile', async ({ page }) => {
  await page.goto('/gaussian-elimination');
  await expect(page.locator('#solve')).toBeDisabled();
  await page.click('#fill-example');
  await expect(page.locator('#user-input')).toHaveValue('1 2 3\n4 5 6');
  await expect(page.locator('#solution-values li')).toHaveText(['x1 = -1', 'x2 = 2']);
  await expect(page.locator('#solution tr')).toHaveCount(2);
  await expect(page.locator('#solution tr').nth(0).locator('td')).toHaveText(['1', '0', '-1']);
  await expect(page.locator('#solution tr').nth(1).locator('td')).toHaveText(['0', '1', '2']);
});

test('fractions, singular systems and errors', async ({ page }) => {
  await page.goto('/gaussian-elimination');
  const input = page.locator('#user-input');
  await input.fill('3 1');
  await input.press('Control+Enter');
  await expect(page.locator('#solution-values li')).toHaveText('x1 = 1/3≈ 0.3333333333');
  await input.fill('1 1 2\n2 2 5');
  await page.click('#solve');
  await expect(page.locator('#solution-kind')).toContainText('no solution');
  await input.fill('1 1 2\n2 2 4');
  await page.click('#solve');
  await expect(page.locator('#solution-kind')).toContainText('infinitely many');
  await expect(page.locator('#solution-values li').first()).toHaveText('x1 = 2 − x2');
  await input.fill('1 2 3\n4 5');
  await page.click('#solve');
  await expect(page.locator('#error-msg')).toContainText('Row 2 has 2 values');
  await expect(page.locator('#output')).toBeHidden();
});
