import { test, expect } from '@playwright/test';

async function pick(page, hand, cardIndex, rank, suit) {
  const row = page.locator(`#starting-hand-${hand}-picker .card-row`).nth(cardIndex);
  await row.locator(`[data-rank="${rank}"]`).click();
  if (suit) await row.locator(`[data-suit="${suit}"]`).click();
}

test('picking hands estimates the odds @mobile', async ({ page }) => {
  await page.goto('/poker-odds-pre-flop');
  await expect(page.locator('#hint-msg')).toBeVisible();
  await pick(page, 1, 0, 'a', 's');
  await pick(page, 1, 1, 'a', 'h');
  await pick(page, 2, 0, 'k', 'c');
  await pick(page, 2, 1, 'k', 'd');
  await expect(page.locator('#odds')).toHaveAttribute('data-state', 'done', { timeout: 15000 });
  const win = parseFloat(await page.locator('#out-win').textContent());
  expect(win).toBeGreaterThan(80.5);
  expect(win).toBeLessThan(81.6);
  await expect(page.locator('#out-meta')).toContainText('random boards');
  await expect(page).toHaveURL(/#AsAh-KcKd$/);
  await expect(page.locator('#hand-1-summary')).toHaveText('A♠ A♥');
});

test('cards in use cannot be picked; duplicates from the URL are flagged', async ({ page }) => {
  await page.goto('/poker-odds-pre-flop#AsAh-KcKd');
  await expect(page.locator('#odds')).toBeVisible();
  // hand 2, card 1: choosing rank A makes the spade (As is hand 1's) unavailable
  await pick(page, 2, 0, 'a');
  const hand2card1 = page.locator('#starting-hand-2-picker .card-row').first();
  await expect(hand2card1.locator('[data-suit="s"]')).toBeDisabled();
  await expect(hand2card1.locator('[data-suit="h"]')).toBeDisabled();
  await expect(hand2card1.locator('[data-suit="d"]')).toBeEnabled();
  // an edited URL with a duplicate card shows the error and flags the conflicting buttons
  await page.goto('/poker-odds-pre-flop#AsAs-KcKd');
  await page.reload();
  await expect(page.locator('#invalid-msg')).toBeVisible();
  await expect(page.locator('#odds')).toBeHidden();
  await expect(page.locator('#starting-hand-1-picker .btn.conflict').first()).toBeVisible();
});

test('random hands and URL restore', async ({ page }) => {
  await page.goto('/poker-odds-pre-flop');
  await page.click('#random-btn');
  await expect(page.locator('#odds')).toBeVisible();
  await expect(page).toHaveURL(/#([2-9TJQKA][cdhs]){2}-([2-9TJQKA][cdhs]){2}$/);
  await page.click('#clear-btn');
  await expect(page.locator('#hint-msg')).toBeVisible();
});

test('exact odds button enumerates all boards', async ({ page }) => {
  await page.goto('/poker-odds-pre-flop#AsAh-KcKd');
  await expect(page.locator('#exact-btn')).toBeVisible({ timeout: 10000 });
  await page.click('#exact-btn');
  await expect(page.locator('#out-meta')).toHaveText(/Exact: all 1,712,304 possible boards/, { timeout: 20000 });
  await expect(page.locator('#out-win')).toHaveText(/^81\.06% \(/);
  await expect(page.locator('#exact-btn')).toBeHidden();
});
