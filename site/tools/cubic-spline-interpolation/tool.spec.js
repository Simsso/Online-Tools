import { test, expect } from '@playwright/test';

test('example, boundary conditions, notes and LaTeX @mobile', async ({ page }) => {
  await page.goto('/cubic-spline-interpolation');
  await expect(page.locator('#boundary-input')).toHaveValue('natural');
  await page.click('#show-example');
  await expect(page.locator('#equation-output mjx-container')).toBeVisible();
  await expect(page.locator('#output a[href="https://timodenk.com/blog/cubic-spline-interpolation/"]')).toBeVisible();
  await expect(page.locator('#visualization svg').first()).toBeVisible();
  const latex = await page.locator('#latex-output').inputValue();
  expect(latex.match(/\\addplot \[domain=/g)).toHaveLength(6);

  for (const b of ['quadratic', 'notaknot', 'periodic']) {
    await page.selectOption('#boundary-input', b);
    await expect(page).toHaveURL(new RegExp(`option=${b}`));
    await expect(page.locator('#error-msg')).toBeHidden();
  }
  await expect(page.locator('#result-notice')).toContainText('not truly periodic');
  await page.fill('#input-x', '2');
  await expect(page.locator('#y-value-output mjx-container')).toBeVisible();
});

test('not-a-knot with three points falls back to a parabola', async ({ page }) => {
  await page.goto('/cubic-spline-interpolation');
  await page.selectOption('#boundary-input', 'notaknot');
  await page.fill('#points-input', '0 1\n2 5\n3 2');
  await page.click('#interpolate');
  await expect(page.locator('#result-notice')).toContainText('at least four points');
  await expect(page.locator('#equation-output mjx-container')).toBeVisible();
});

test('shared link restores points and boundary', async ({ page }) => {
  await page.goto('/cubic-spline-interpolation#points=0%200%3B1%201%3B2%20-1%3B3%200&option=periodic');
  await expect(page.locator('#boundary-input')).toHaveValue('periodic');
  await expect(page.locator('#output')).toBeVisible();
  await expect(page.locator('#result-notice')).toBeHidden();
});
