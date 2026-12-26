import { test, expect } from '@playwright/test';

const equity = (page, p) => page.locator(`[data-player="${p}"] .p-equity`);

test('pick cards from the deck, exact result and URL state @mobile', async ({ page }) => {
  await page.goto('/poker-equity');
  // the first slot is selected: pick As Ah for player 1, then Kc Kd for player 2
  for (const c of ['As', 'Ah', 'Kc', 'Kd']) await page.click(`#deck [data-card="${c}"]`);
  await expect(page).toHaveURL(/#p=AsAh&p=KcKd$/);
  // As is used now, so it can't be picked again
  await expect(page.locator('#deck [data-card="As"]')).toBeDisabled();
  await expect(page.locator('#out-meta')).toHaveText(/Exact: all 1,712,304 possible deals evaluated/, { timeout: 20000 });
  await expect(equity(page, 0)).toHaveText('81.26%');
  await expect(equity(page, 1)).toHaveText('18.74%');
  // reload restores everything
  await page.reload();
  await expect(page.locator('[data-slot="0-0"]')).toHaveText('A♠');
  await expect(equity(page, 0)).toHaveText('81.26%', { timeout: 20000 });
});

test('typing cards, board, three players and a range', async ({ page }) => {
  await page.goto('/poker-equity#p=AhKh&p=2c2d');
  await expect(page.locator('#out-meta')).toContainText(/deals/, { timeout: 20000 });
  // select the first board slot and type the flop
  await page.click('[data-slot="b-0"]');
  for (const k of ['q', 'h', '7', 'h', '3', 's']) await page.keyboard.press(k);
  await expect(page).toHaveURL(/b=Qh7h3s/);
  await expect(page.locator('#out-meta')).toHaveText(/Exact: all 990 possible deals/);
  await expect(equity(page, 0)).toHaveText('57.17%');
  // Backspace clears the selected slot (the turn slot is selected now and empty; go back to the flop)
  await page.click('[data-slot="b-2"]');
  await page.keyboard.press('Backspace');
  await expect(page).toHaveURL(/b=Qh7h$/);
  // add a third player with a range
  await page.click('#add-player');
  await page.click('[data-player="2"] [data-mode="range"]');
  await page.fill('[data-range="2"]', 'QQ+, AKs');
  await expect(page.locator('[data-range-info="2"]')).toContainText('combos');
  await expect(page).toHaveURL(/p=QQ%2B%2C\+AKs|p=QQ%2B%2C%20AKs/);
  await expect(equity(page, 2)).toHaveText(/%$/, { timeout: 20000 });
  // the grid reflects the range and edits it
  await page.click('[data-player="2"] button:has-text("Grid")');
  await expect(page.locator('[data-player="2"] .cell[data-cls="KK"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-player="2"] .cell[data-cls="JJ"]').click();
  await expect(page.locator('[data-range="2"]')).toHaveValue('JJ+, AKs');
  // invalid range shows the parser error
  await page.fill('[data-range="2"]', 'QQ+, xyz');
  await expect(page.locator('[data-range-info="2"]')).toContainText('"xyz" is not a valid');
  await expect(page.locator('#error-msg')).toBeVisible();
});

test('Monte Carlo for big situations, then exact on request', async ({ page }) => {
  await page.goto('/poker-equity#p=AsAh&p=KcKd&p=QsQh'); // 3 × C(46,5) ≈ 4.1M evaluations: just above the auto-exact limit
  await expect(page.locator('#out-meta')).toContainText('Estimated from', { timeout: 20000 });
  await expect(page.locator('#exact-btn')).toBeVisible();
  await page.click('#exact-btn');
  await expect(page.locator('#out-meta')).toHaveText(/Exact: all [\d,]+ possible deals/, { timeout: 30000 });
  await expect(page.locator('#exact-btn')).toBeHidden();
  await expect(page.locator('#cats')).toBeVisible();
});

test('remove players and conflicting ranges', async ({ page }) => {
  await page.goto('/poker-equity#p=AsAh&p=AdAc&p=AA');
  await expect(page.locator('#error-msg')).toContainText(/no hand in the range is possible|conflict/);
  await page.click('button[aria-label="Remove player 3"]');
  await expect(page.locator('[data-player]')).toHaveCount(2);
  await expect(page.locator('#error-msg')).toBeHidden();
  await expect(page.locator('#out-meta')).toContainText('Exact', { timeout: 20000 });
  await expect(page.locator('button[aria-label^="Remove player"]')).toHaveCount(0);
});
