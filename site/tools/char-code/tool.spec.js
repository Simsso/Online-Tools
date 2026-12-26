import { test, expect } from '@playwright/test';

test('shows code of the last character, example and astral characters', async ({ page }) => {
  await page.goto('/char-code');
  await expect(page.locator('.html-syntax')).toBeHidden();
  await page.click('#show-example');
  await expect(page.locator('#output')).toHaveText('9660');
  await expect(page.locator('#html-syntax-output')).toHaveText('&#9660;');
  await page.fill('#user-input', 'abc');
  await expect(page.locator('#user-input')).toHaveValue('c');
  await expect(page.locator('#output')).toHaveText('99');
  await page.fill('#user-input', 'x😀');
  await expect(page.locator('#user-input')).toHaveValue('😀');
  await expect(page.locator('#output')).toHaveText('128512');
  await expect(page.locator('#details-wrap')).toContainText('U+1F600');
  await expect(page.locator('#details-wrap')).toContainText('55357 56832');
  await page.fill('#user-input', '');
  await expect(page.locator('.html-syntax')).toBeHidden();
});
