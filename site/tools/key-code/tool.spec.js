import { test, expect } from '@playwright/test';

test('shows key, keyCode, code, modifiers and recent keys', async ({ page }) => {
  await page.goto('/key-code');
  await expect(page.locator('#user-input')).toBeFocused();
  await page.keyboard.press('a');
  await expect(page.locator('.key')).toHaveText('"a"');
  await expect(page.locator('.key-code')).toHaveText('65');
  await expect(page.locator('.key-physical')).toHaveText('KeyA');
  await expect(page.locator('#user-input')).toHaveValue('');
  await page.keyboard.press('Control+Shift+K');
  await expect(page.locator('.key-combo')).toHaveText('Ctrl + Shift + K');
  await expect(page.locator('.key-modifiers')).toHaveText('Ctrl, Shift');
  await page.keyboard.press('Enter');
  await expect(page.locator('.key')).toHaveText('"Enter"');
  await expect(page.locator('.key-code')).toHaveText('13');
  await expect(page.locator('#recent tr')).toHaveCount(5); // a, Control, Shift, K, Enter
  await page.click('#clear-recent');
  await expect(page.locator('#recent-wrap')).toBeHidden();
});
