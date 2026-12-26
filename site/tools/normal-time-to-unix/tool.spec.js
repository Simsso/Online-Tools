import { test, expect } from '@playwright/test';

test.use({ timezoneId: 'Europe/Berlin', locale: 'en-US' });

test('converts local and UTC date/time, history', async ({ page }) => {
  await page.goto('/normal-time-to-unix');
  await expect(page.locator('#unix-output')).not.toHaveText('');
  await page.fill('#date-input', '2026-12-26');
  await page.fill('#time-input', '16:16:00');
  await expect(page.locator('#unix-output')).toHaveText('1798298160');
  await page.selectOption('#tz-select', 'utc');
  await expect(page.locator('#unix-output')).toHaveText('1798301760');
  await page.fill('#time-input', '15:16:00');
  await expect(page.locator('#unix-output')).toHaveText('1798298160');
  await page.click('#add-to-history');
  await expect(page.locator('.history tbody td').first()).toHaveText('2026-12-26 15:16:00 UTC');
  await expect(page.locator('.history tbody td').nth(1)).toHaveText('1798298160');
});

test('now button and empty time', async ({ page }) => {
  await page.goto('/normal-time-to-unix');
  await page.click('#now-btn');
  const v = Number(await page.locator('#unix-output').textContent());
  expect(Math.abs(v - Date.now() / 1000)).toBeLessThan(5);
  await page.fill('#time-input', '');
  await page.fill('#date-input', '1970-01-01');
  await expect(page.locator('#unix-output')).toHaveText('-3600');
});
