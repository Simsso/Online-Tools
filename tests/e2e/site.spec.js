import { test, expect } from '@playwright/test';
import { TOOLS, REMOVED } from '../../site/registry.js';

test('home lists every tool and search filters @mobile', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#all-tools .tool-card')).toHaveCount(TOOLS.length);
  await page.fill('#tool-search', 'morse');
  await expect(page.locator('#all-tools .tool-card:visible')).toHaveCount(2);
  await expect(page.locator('#featured')).toBeHidden();
  await page.fill('#tool-search', 'zzzz');
  await expect(page.locator('#no-results')).toBeVisible();
});

test('legacy ?p= links redirect', async ({ page }) => {
  await page.goto('/?p=word-count');
  await expect(page).toHaveURL(/\/word-count$/);
});

test('removed tools redirect home', async ({ page }) => {
  for (const slug of REMOVED) {
    await page.goto(`/${slug}`);
    await expect(page).toHaveURL(/\/$/);
  }
});

test('unknown page is a 404', async ({ page }) => {
  const res = await page.goto('/does-not-exist');
  expect(res.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
});

for (const t of TOOLS) {
  test(`${t.slug} loads without errors @mobile`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`/${t.slug}`);
    await expect(page.locator('h1')).toHaveText(t.title);
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
    // nothing may overflow the viewport horizontally (mobile friendliness)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('legacy home links go home', async ({ page }) => {
  await page.goto('/?p=home');
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/index.php?p=word-count');
  await expect(page).toHaveURL(/\/word-count$/);
  await page.goto('/index.php');
  await expect(page.locator('h1')).toHaveText('Online Tools');
});

test('contact page shows the right email address', async ({ page }) => {
  await page.goto('/contact');
  const link = page.locator('#contact-email');
  await expect(link).toHaveText('tools@timodenk.com');
  await expect(link).toHaveAttribute('href', 'mailto:tools@timodenk.com');
});
