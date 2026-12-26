import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
});

test('starts, ticks through the bar and stops @mobile', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/metronome#bpm=240&sig=3/4&sub=1&acc=211');
  await expect(page.locator('#bpm-display')).toHaveText('240');
  await expect(page.locator('.met-beat')).toHaveCount(3);
  await page.click('#start-btn');
  await expect(page.locator('#start-btn')).toHaveText('Stop');
  // 240 BPM = 4 beats per second: the indicator must cycle through beats 1..3
  await expect.poll(async () => Number(await page.locator('#beats').getAttribute('data-ticks')), { timeout: 5000 }).toBeGreaterThan(5);
  await expect(page.locator('.met-beat.active')).toHaveCount(1);
  await page.click('#start-btn');
  await expect(page.locator('#start-btn')).toHaveText('Start');
  await expect(page.locator('.met-beat.active')).toHaveCount(0);
  // Space toggles when nothing interactive is focused
  await page.locator('h1').click();
  await page.keyboard.press('Space');
  await expect(page.locator('#start-btn')).toHaveText('Stop');
  await page.keyboard.press('Space');
  await expect(page.locator('#start-btn')).toHaveText('Start');
  expect(errors).toEqual([]);
});

test('tempo controls, tap tempo and URL state', async ({ page }) => {
  await page.goto('/metronome');
  await expect(page.locator('#bpm-display')).toHaveText('100');
  await expect(page.locator('#marking')).toHaveText('Andante');
  await page.click('#bpm-up');
  await page.click('#bpm-up');
  await expect(page.locator('#bpm-display')).toHaveText('102');
  await page.click('#bpm-down');
  await expect(page.locator('#bpm-display')).toHaveText('101');
  await page.fill('#bpm-input', '144');
  await expect(page.locator('#bpm-display')).toHaveText('144');
  await expect(page.locator('#marking')).toHaveText('Allegro');
  await page.fill('#bpm-input', '999'); // out of range: ignored while typing, reset on blur
  await expect(page.locator('#bpm-display')).toHaveText('144');
  await page.locator('#bpm-slider').fill('60');
  await expect(page.locator('#bpm-display')).toHaveText('60');

  // tap tempo: 4 taps 500 ms apart = 120 BPM
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z')); // time only moves via runFor
  for (let i = 0; i < 4; i++) {
    await page.locator('#tap-btn').click();
    await page.clock.runFor(500);
  }
  await expect(page.locator('#bpm-display')).toHaveText('120');

  // time signature, subdivision and accents go to the URL
  await page.selectOption('#sig-select', '6/8');
  await expect(page.locator('.met-beat')).toHaveCount(6);
  await expect(page.locator('.met-beat').nth(3)).toHaveAttribute('data-level', '2');
  await page.selectOption('#sub-select', '3');
  await page.locator('.met-beat').nth(1).click(); // normal -> muted
  await expect(page.locator('.met-beat').nth(1)).toHaveAttribute('data-level', '0');
  await expect(page).toHaveURL(/#bpm=120&sig=6\/8&sub=3&acc=201211$/);

  await page.selectOption('#sig-select', 'custom');
  await expect(page.locator('#custom-field')).toBeVisible();
  await page.fill('#custom-beats', '9');
  await expect(page.locator('.met-beat')).toHaveCount(9);
  await expect(page).toHaveURL(/sig=9\/4/);

  // restore from URL, and from storage when the URL has no state
  await page.goto('/metronome#bpm=77&sig=5/4&sub=2&acc=20111');
  await page.reload();
  await expect(page.locator('#bpm-display')).toHaveText('77');
  await expect(page.locator('#sig-select')).toHaveValue('5/4');
  await expect(page.locator('#sub-select')).toHaveValue('2');
  await expect(page.locator('.met-beat').nth(1)).toHaveAttribute('data-level', '0');
});
