import { test, expect } from '@playwright/test';

test('example interpolates, evaluates and exports LaTeX @mobile', async ({ page }) => {
  await page.goto('/polynomial-interpolation');
  await page.click('#show-example');
  await expect(page.locator('#equation-output mjx-container')).toBeVisible();
  await expect(page.locator('#visualization svg').first()).toBeVisible();
  await page.fill('#input-x', '100');
  await expect(page.locator('#y-value-output mjx-container')).toBeVisible();
  await expect(page.locator('#latex-output')).toHaveValue(/\\addplot \[domain=-1.5:10\] \{[+-][\d.e+-]+\*x\^4/);
});

test('simple parabola', async ({ page }) => {
  await page.goto('/polynomial-interpolation#points=-1%201%3B0%200%3B1%201');
  await expect(page.locator('#equation-output mjx-container')).toBeVisible();
  await expect(page.locator('#latex-output')).toHaveValue(/\{\+1\*x\^2/);
});
