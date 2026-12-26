import { test, expect } from '@playwright/test';

test('measures keystrokes and resets when cleared', async ({ page }) => {
  await page.goto('/typing-speed');
  const input = page.locator('#main-input');
  await expect(input).toBeFocused();
  await expect(page.locator('#stats')).toBeHidden();
  await input.pressSequentially('hello', { delay: 50 });
  await expect(page.locator('#stats')).toBeVisible();
  await expect(page.locator('#count-output')).toHaveText('5');
  const rate = Number(await page.locator('#speed-output').textContent());
  expect(rate).toBeGreaterThan(5);
  expect(rate).toBeLessThan(40);
  await expect(page.locator('#speed-output')).toHaveText(/^\d+\.\d{4}$/);
  await input.fill('');
  await expect(page.locator('#stats')).toBeHidden();
});
