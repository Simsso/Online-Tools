import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('renders a preview, cycles examples and downloads every format @mobile', async ({ page }) => {
  await page.goto('/tex-math-to-image-conversion');
  await page.click('#sample-button');
  await expect(page.locator('#math-input')).toHaveValue('e^{i\\pi }+1=0');
  await expect(page.locator('#preview img')).toBeVisible();
  await expect(page.locator('#dimensions')).toHaveText(/^\d+ × \d+ px$/);
  await page.click('#sample-button');
  await expect(page.locator('#math-input')).toHaveValue('E=mc^2');
  await expect(page.locator('.download-btn').first()).toBeEnabled();

  for (const [format, magic] of [['svg', '<svg'], ['png', '\x89PNG'], ['jpg', '\xff\xd8'], ['bmp', 'BM']]) {
    const [download] = await Promise.all([page.waitForEvent('download'), page.click(`.download-btn[data-format="${format}"]`)]);
    expect(download.suggestedFilename()).toBe(`equation.${format}`);
    const bytes = readFileSync(await download.path());
    expect(bytes.subarray(0, magic.length).toString('latin1')).toBe(magic);
    if (format === 'svg') {
      const svg = bytes.toString('utf8');
      // every referenced glyph is defined inside the file itself
      for (const [, id] of svg.matchAll(/href="#([^"]+)"/g)) expect(svg).toContain(`id="${id}"`);
    }
  }
});

test('shows TeX errors and disables downloads', async ({ page }) => {
  await page.goto('/tex-math-to-image-conversion');
  await page.fill('#math-input', '\\frac{1}{');
  await expect(page.locator('#tex-error')).toBeVisible();
  await expect(page.locator('.download-btn').first()).toBeDisabled();
  await page.fill('#math-input', 'x^2');
  await expect(page.locator('#tex-error')).toBeHidden();
  await expect(page.locator('.download-btn').first()).toBeEnabled();
});

test('restores the formula from the URL', async ({ page }) => {
  await page.goto('/tex-math-to-image-conversion#tex=a%2Bb');
  await expect(page.locator('#math-input')).toHaveValue('a+b');
  await expect(page.locator('#preview img')).toBeVisible();
});
