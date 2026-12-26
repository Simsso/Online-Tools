import { test, expect } from '@playwright/test';

test('converts RGB to HEX, validates, keeps history', async ({ page }) => {
  await page.goto('/rgb-to-hex-conversion');
  await expect(page.locator('#input-r')).toBeFocused();
  await page.fill('#input-r', '0');
  await page.fill('#input-g', '51');
  await expect(page.locator('#hex-output')).toHaveText('');
  await page.fill('#input-b', '255');
  await expect(page.locator('#hex-output')).toHaveText('#0033FF');
  await expect(page.locator('#color-preview')).toHaveCSS('background-color', 'rgb(0, 51, 255)');
  await page.click('#add-to-history');
  await expect(page.locator('.history tbody td').nth(1)).toHaveText('rgb(0, 51, 255)');
  await expect(page.locator('.history tbody td').nth(2)).toHaveText('#0033FF');

  await page.fill('#input-b', '300');
  await expect(page.locator('#hex-output')).toHaveText('');
  await expect(page.locator('#error-msg')).toBeVisible();
  await expect(page.locator('#add-to-history')).toBeDisabled();
});

test('pasting an rgb() value fills all fields', async ({ page, context }) => {
  await page.goto('/rgb-to-hex-conversion');
  await page.locator('#input-r').focus();
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData('text', 'rgb(50, 120, 180)');
    document.querySelector('#input-r').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await expect(page.locator('#input-g')).toHaveValue('120');
  await expect(page.locator('#hex-output')).toHaveText('#3278B4');
});
