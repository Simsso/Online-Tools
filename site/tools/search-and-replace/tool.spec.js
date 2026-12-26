import { test, expect } from '@playwright/test';

test('replaces with regex, counts, escapes HTML, reports bad regex @mobile', async ({ page }) => {
  await page.goto('/search-and-replace');
  await page.fill('#user-input', '2024-01-05 and <i>2023-12-31</i>');
  await page.fill('#user-input-search', '(\\d+)-(\\d+)-(\\d+)');
  await page.fill('#user-input-replace', '$3.$2.$1');
  await expect(page.locator('#output')).toHaveText('05.01.2024 and <i>31.12.2023</i>');
  await expect(page.locator('#output i')).toHaveCount(0);
  await expect(page.locator('#match-count')).toHaveText('(2 matches replaced)');

  await page.fill('#user-input-search', '(');
  await expect(page.locator('#error-msg')).toBeVisible();
  await expect(page.locator('#output')).toHaveText('2024-01-05 and <i>2023-12-31</i>');

  await page.uncheck('#option-regex');
  await expect(page.locator('#error-msg')).toBeHidden();
  await page.fill('#user-input-search', 'AND');
  await page.fill('#user-input-replace', '&');
  await page.uncheck('#option-case');
  await expect(page.locator('#output')).toHaveText('2024-01-05 & <i>2023-12-31</i>');
});
