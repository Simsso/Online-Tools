import { test, expect } from '@playwright/test';

test('example interpolates with note, graph, evaluation and LaTeX @mobile', async ({ page }) => {
  await page.goto('/quadratic-interpolation');
  await page.click('#show-example');
  await expect(page.locator('#equation-output mjx-container')).toBeVisible();
  await expect(page.locator('#output')).toContainText('first sub-function to be linear');
  await expect(page.locator('#visualization svg').first()).toBeVisible();
  await page.fill('#input-x', '-1.5');
  await expect(page.locator('#y-value-output mjx-container')).toBeVisible();
  await expect(page.locator('#latex-output')).toHaveValue(/\*x\^2/);
});
