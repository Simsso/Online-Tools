import { test, expect } from '@playwright/test';

test('selecting key signatures highlights positions and enharmonic keys @mobile', async ({ page }) => {
  await page.goto('/violin-fingerboard-map');
  await expect(page.locator('.key-btn')).toHaveCount(16);
  await expect(page.locator('#key-name')).toHaveText('C major');
  await expect(page.locator('.key-btn[data-key="0s"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.key-btn[data-key="0f"]')).toHaveClass(/equivalent/);
  const on = page.locator('#fbd path.on');
  const cMajor = await on.count();
  expect(cMajor).toBeGreaterThan(10);
  await page.click('.key-btn[data-key="5s"]');
  await expect(page.locator('#key-name')).toHaveText('B major');
  await expect(page.locator('.key-btn[data-key="7f"]')).toHaveClass(/equivalent/);
  await expect(page.locator('#fbd path.key-fs.on').first()).toBeAttached();
  await expect(page.locator('#fbd path.key-f.on')).toHaveCount(0);
  // keyboard accessible
  await page.locator('.key-btn[data-key="1f"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#key-name')).toHaveText('F major');
  await page.reload();
  await expect(page.locator('#key-name')).toHaveText('F major');
});
