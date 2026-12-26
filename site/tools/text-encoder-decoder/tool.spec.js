import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('encodes live, swaps, and keeps state in the URL @mobile', async ({ page }) => {
  await page.goto('/text-encoder-decoder');
  await page.fill('#input', 'Grüße 😀');
  await expect(page.locator('#output')).toHaveValue('R3LDvMOfZSDwn5iA');
  await expect(page.locator('#output-label')).toHaveText('Base64');
  await expect(page.locator('#input-stats')).toHaveText('7 chars · 12 bytes');

  await page.click('#swap-btn');
  await expect(page.locator('#input')).toHaveValue('R3LDvMOfZSDwn5iA');
  await expect(page.locator('#output')).toHaveValue('Grüße 😀');
  await expect(page.locator('#dir-decode')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#detect-msg')).toBeHidden();
  await expect(page).toHaveURL(/#mode=base64&dir=decode&text=R3LDvMOfZSDwn5iA$/);

  // URL restore
  await page.goto('/text-encoder-decoder#mode=url-component&dir=encode&text=a%20b%26c');
  await expect(page.locator('#mode')).toHaveValue('url-component');
  await expect(page.locator('#output')).toHaveValue('a%20b%26c');
});

test('modes, HTML scope option and errors', async ({ page }) => {
  await page.goto('/text-encoder-decoder');
  await page.selectOption('#mode', 'html');
  await expect(page.locator('#html-scope-field')).toBeVisible();
  await page.fill('#input', '<a> & é😀');
  await expect(page.locator('#output')).toHaveValue('&lt;a&gt; &amp; é😀');
  await page.selectOption('#html-scope', 'all');
  await expect(page.locator('#output')).toHaveValue('&lt;a&gt; &amp; &eacute;&#x1F600;');

  await page.click('#dir-decode');
  await expect(page.locator('#html-scope-field')).toBeHidden();
  await page.fill('#input', '&amp;&nbsp;&#x1F600;&bogus;');
  await expect(page.locator('#output')).toHaveValue('&\u00a0😀&bogus;');
  await expect(page.locator('#warn-msg')).toContainText('&bogus;');

  await page.selectOption('#mode', 'base64');
  await page.fill('#input', 'ab$c');
  await expect(page.locator('#error-msg')).toContainText('Invalid Base64 character "$" at position 3');
  await expect(page.locator('#output')).toHaveValue('');
  await expect(page.locator('#input')).toHaveAttribute('aria-invalid', 'true');

  await page.selectOption('#mode', 'url-component');
  await page.fill('#input', '100%');
  await expect(page.locator('#error-msg')).toContainText('Malformed escape');
});

test('suggests decoding when the input looks encoded', async ({ page }) => {
  await page.goto('/text-encoder-decoder');
  await page.fill('#input', 'SGVsbG8sIFdvcmxkIQ==');
  await expect(page.locator('#detect-msg')).toBeVisible();
  await page.click('#detect-btn');
  await expect(page.locator('#dir-decode')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#output')).toHaveValue('Hello, World!');
  await expect(page.locator('#detect-msg')).toBeHidden();
  await page.click('#dir-encode');
  await page.fill('#input', 'just text');
  await expect(page.locator('#detect-msg')).toBeHidden();
});

test('file to Base64 data URL and back to a downloaded file', async ({ page }) => {
  await page.goto('/text-encoder-decoder');
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 1, 2, 255]);
  await page.check('#data-url');
  await page.setInputFiles('#file-input', { name: 'tiny.png', mimeType: 'image/png', buffer: png });
  await expect(page.locator('#input')).toHaveValue(`data:image/png;base64,${png.toString('base64')}`);
  await expect(page.locator('#warn-msg')).toContainText('not UTF-8');
  await expect(page.locator('#download-btn')).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#download-btn')]);
  expect(download.suggestedFilename()).toBe('decoded.png');
  expect(Buffer.compare(await readFile(await download.path()), png)).toBe(0);
});
