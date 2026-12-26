import { test, expect } from '@playwright/test';

test('hashes live in the browser with every algorithm', async ({ page }) => {
  await page.goto('/hash-function');
  // empty input hashes the empty string with the default SHA-256
  await expect(page.locator('#hash-output')).toHaveText('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  await page.fill('#input-value', 'abc');
  await expect(page.locator('#hash-output')).toHaveText('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  await page.selectOption('#input-algorithm', 'md5');
  await expect(page.locator('#hash-output')).toHaveText('900150983cd24fb0d6963f7d28e17f72');
  await page.check('#uppercase');
  await expect(page.locator('#hash-output')).toHaveText('900150983CD24FB0D6963F7D28E17F72');
  await page.check('#show-all');
  await expect(page.locator('#all-hashes tr')).toHaveCount(29);
  await expect(page.locator('#all-hashes')).toContainText('A9993E364706816ABA3E25717850C26C9CD0D89D'); // SHA-1
  await page.reload();
  await expect(page.locator('#show-all')).toBeChecked();
  await expect(page.locator('#error-message')).toBeHidden();
});
