import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.15; // every digit is "1"
    localStorage.setItem('digit-span:settings', JSON.stringify({ speed: 100, audio: false }));
  });
});

test('success, next, failure, repeat and best length', async ({ page }) => {
  await page.goto('/digit-span-test');
  await page.click('#primary-btn');
  await expect(page.locator('#sequence-length')).toHaveText('4 symbols');
  const input = page.locator('#primary-input');
  await expect(input).toBeEnabled();
  await expect(input).toBeFocused();
  // non-symbol keys are ignored
  await page.keyboard.press('Shift');
  await page.keyboard.press('Backspace');
  await input.pressSequentially('1111');
  await expect(page.locator('#info-output')).toContainText('Correct');
  await expect(page.locator('#best-output')).toContainText('4 digits');
  await page.click('#primary-btn'); // Next
  await expect(page.locator('#sequence-length')).toHaveText('5 symbols');
  await expect(input).toBeEnabled();
  await input.pressSequentially('12');
  await expect(page.locator('#info-output')).toContainText('failed at a digit sequence length of 5');
  await expect(page.locator('#info-output')).toContainText('"1 1 1 1 1"');
  await expect(page.locator('#primary-btn')).toHaveText('Restart');
  await page.click('#repeat-btn');
  await expect(page.locator('#sequence-length')).toHaveText('5 symbols');
  await page.reload();
  await expect(page.locator('#best-output')).toContainText('4 digits');
});

test('works with input events only (virtual keyboards) @mobile', async ({ page }) => {
  await page.goto('/digit-span-test');
  await page.click('#primary-btn');
  const input = page.locator('#primary-input');
  await expect(input).toBeEnabled();
  await input.evaluate((el) => { el.value = '1111'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await expect(page.locator('#info-output')).toContainText('Correct');
});

test('modes change the target order', async ({ page }) => {
  await page.goto('/digit-span-test');
  await page.selectOption('#test-mode', 'reversed');
  await page.click('#primary-btn');
  const input = page.locator('#primary-input');
  await expect(input).toBeEnabled();
  await input.pressSequentially('1111');
  await expect(page.locator('#info-output')).toContainText('Correct');
});
