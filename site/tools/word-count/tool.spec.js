import { test, expect } from '@playwright/test';

test('counts live as you type @mobile', async ({ page }) => {
  await page.goto('/word-count');
  await expect(page.locator('#user-input')).toBeFocused();
  await expect(page.locator('#output-words')).toHaveText('0');
  await page.fill('#user-input', 'The cat sat.\nThe dog ran!\n\n<b>Bold</b>');
  await expect(page.locator('#output-words')).toHaveText('7');
  await expect(page.locator('#output-sentences')).toHaveText('3');
  await expect(page.locator('#output-paragraphs')).toHaveText('3');
  await expect(page.locator('#output-unique-words')).toHaveText('6');
  await expect(page.locator('#output-words + .stat-label')).toHaveText('words');
  await page.fill('#user-input', 'one');
  await expect(page.locator('#output-words + .stat-label')).toHaveText('word');
});
