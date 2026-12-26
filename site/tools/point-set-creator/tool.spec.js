import { test, expect } from '@playwright/test';

test('clicking adds normalized points, settings change the output', async ({ page }) => {
  await page.goto('/point-set-creator');
  const canvas = page.locator('#previewCanvas');
  const box = await canvas.boundingBox();
  await canvas.click({ position: { x: box.width / 2, y: box.height / 4 } });
  await canvas.click({ position: { x: box.width / 4, y: box.height / 2 } });
  await expect(page.locator('#point-count')).toHaveText('(2)');
  const lines = (await page.locator('#output').textContent()).split('\n');
  expect(lines).toHaveLength(2);
  const [, id, x, y] = /^\((\d);([\d.]+);([\d.]+)\)$/.exec(lines[0]);
  expect(id).toBe('0');
  expect(Math.abs(Number(x) - 0.5)).toBeLessThan(0.02);
  expect(Math.abs(Number(y) - 0.25)).toBeLessThan(0.02);

  await page.fill('#input-decimals', '1');
  await page.fill('#input-separator', ',');
  await page.uncheck('#input-in-parentheses');
  await page.fill('#input-id-offset', '1');
  await expect(page.locator('#output')).toHaveText(/^1,0\.5,0\.\d\n2,0\.\d,0\.5$/);
  await page.selectOption('#input-origin', 'bottom');
  await expect(page.locator('#output')).toHaveText(/^1,0\.5,0\.[78]/);

  await page.click('#btn-undo');
  await expect(page.locator('#point-count')).toHaveText('(1)');
  await page.click('#btn-reset');
  await expect(page.locator('#output')).toHaveText('');
});

test('coordinates stay normalized on a scaled canvas @mobile', async ({ page }) => {
  await page.goto('/point-set-creator');
  const canvas = page.locator('#previewCanvas');
  const box = await canvas.boundingBox();
  await canvas.click({ position: { x: box.width - 5, y: box.height - 5 } }); // not in the rounded corner
  const [, x, y] = /^\(0;([\d.]+);([\d.]+)\)$/.exec(await page.locator('#output').textContent());
  expect(Number(x)).toBeGreaterThan(0.97);
  expect(Number(x)).toBeLessThanOrEqual(1);
  expect(Number(y)).toBeGreaterThan(0.97);
});

test('dragging adds several points', async ({ page }) => {
  await page.goto('/point-set-creator');
  const box = await page.locator('#previewCanvas').boundingBox();
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 200, box.y + 20, { steps: 20 });
  await page.mouse.up();
  const n = Number((await page.locator('#point-count').textContent()).replace(/\D/g, ''));
  expect(n).toBeGreaterThan(5);
});
