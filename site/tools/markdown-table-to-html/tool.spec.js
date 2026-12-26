import { test, expect } from '@playwright/test';

test('example converts to HTML code and a safe preview @mobile', async ({ page }) => {
  await page.goto('/markdown-table-to-html');
  await page.click('#sample-btn');
  await expect(page.locator('#html-output')).toHaveValue(/^<table>\n<tr><th>Tables<\/th><th style="text-align: center;">Are<\/th><th style="text-align: right;">Cool<\/th><\/tr>/);
  await expect(page.locator('#render-output tr')).toHaveCount(4);
  await expect(page.locator('#render-output tr').first().locator('th')).toHaveCount(3);

  await page.fill('#main-input', '| <img src=x onerror=alert(1)> |\n|---|');
  await expect(page.locator('#render-output img')).toHaveCount(0);
  await expect(page.locator('#render-output th')).toHaveText('<img src=x onerror=alert(1)>');
});
