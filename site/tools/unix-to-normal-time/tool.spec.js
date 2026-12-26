import { test, expect } from '@playwright/test';

test.use({ timezoneId: 'Europe/Berlin', locale: 'en-US' });

test('prefills the current time and converts input', async ({ page }) => {
  await page.goto('/unix-to-normal-time');
  const input = page.locator('#unix-input');
  await expect(input).toBeFocused();
  const now = Math.floor(Date.now() / 1000);
  expect(Math.abs(Number(await input.inputValue()) - now)).toBeLessThan(5);
  await expect(page.locator('#out-relative')).toHaveText(/now|second/);

  await input.fill('1798298160');
  await expect(page.locator('#normal-output')).toHaveText('26. Dec 2026 16:16:00');
  await expect(page.locator('#out-utc')).toHaveText('26. Dec 2026 15:16:00');
  await expect(page.locator('#out-iso')).toHaveText('2026-12-26T15:16:00Z');
  await page.click('#add-to-history');
  await expect(page.locator('.history tbody tr')).toHaveCount(1);
  await expect(page.locator('.history tbody td').first()).toHaveText('1798298160');
});

test('millisecond hint and invalid input', async ({ page }) => {
  await page.goto('/unix-to-normal-time');
  const input = page.locator('#unix-input');
  await input.fill('1798298160000');
  await expect(page.locator('#ms-hint')).toBeVisible();
  await page.click('#ms-convert');
  await expect(input).toHaveValue('1798298160');
  await expect(page.locator('#ms-hint')).toBeHidden();
  await input.fill('abc');
  await expect(page.locator('#error-msg')).toBeVisible();
  await expect(page.locator('#add-to-history')).toBeDisabled();
  await page.click('#now-btn');
  await expect(page.locator('#error-msg')).toBeHidden();
});
