import { test, expect } from '@playwright/test';

test.describe('with permission', () => {
  test.use({ geolocation: { latitude: 48.137, longitude: 11.575, accuracy: 10 }, permissions: ['geolocation'] });
  test('reads the position', async ({ page }) => {
    await page.goto('/browser-geolocation');
    await page.click('#btn-update');
    await expect(page.locator('#table-output')).toContainText('48.137°');
    await expect(page.locator('#table-output')).toContainText('11.575°');
    await expect(page.locator('#map-link')).toHaveAttribute('href', /mlat=48.137&mlon=11.575/);
    await expect(page.locator('#btn-update')).toBeEnabled();
    await expect(page.locator('#loading-info')).toBeHidden();
  });
});

test('shows an error when permission is denied', async ({ page, context }) => {
  await context.clearPermissions();
  await page.goto('/browser-geolocation');
  await page.evaluate(() => {
    navigator.geolocation.getCurrentPosition = (ok, fail) => setTimeout(() => fail({ code: 1, message: 'denied' }), 10);
  });
  await page.click('#btn-update');
  await expect(page.locator('#error-info')).toContainText('Permission denied');
  await expect(page.locator('#loading-info')).toBeHidden();
  await expect(page.locator('#btn-update')).toBeEnabled();
});
