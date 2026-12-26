import { test, expect } from '@playwright/test';

// treble clef only, so the expected note can be derived from the staff position
const NOTES = ['c', 'd', 'e', 'f', 'g', 'a', 'b'];
const noteAt = (bass, pos) => NOTES[(18 - pos + (bass ? 6 : 4)) % 7];

test('answering by typing and by buttons, solution, clef toggles @mobile', async ({ page }) => {
  await page.goto('/piano-note-practice');
  const staff = page.locator('#note-generic');
  const read = async () => ({ clef: await staff.getAttribute('data-clef'), pos: Number(await staff.getAttribute('data-note-pos')) });
  let n = await read();
  expect(['bass', 'treble']).toContain(n.clef);
  await page.fill('#note-user-input', noteAt(n.clef === 'bass', n.pos).toUpperCase());
  await page.press('#note-user-input', 'Enter');
  await expect(page.locator('#input-info-box')).toHaveText('Correct!');
  await expect(page.locator('#score-correct')).toHaveText('1');
  await expect(page.locator('#note-user-input')).toHaveValue('');

  n = await read();
  const wrong = NOTES.find((x) => x !== noteAt(n.clef === 'bass', n.pos));
  await page.click(`[data-note="${wrong}"]`);
  await expect(page.locator('#input-info-box')).toContainText('wrong');
  await expect(page.locator('#score-streak')).toHaveText('0');
  await page.click(`[data-note="${noteAt(n.clef === 'bass', n.pos)}"]`);
  await expect(page.locator('#score-correct')).toHaveText('2');
  await expect(page.locator('#score-attempts')).toHaveText('3');

  await page.click('#show-solution');
  n = await read();
  await expect(page.locator('#input-info-box')).toContainText(`The correct solution is ${noteAt(n.clef === 'bass', n.pos)}`);

  await page.uncheck('#bass-clef-enabled');
  await expect(staff).toHaveAttribute('data-clef', 'treble');
  await page.uncheck('#treble-clef-enabled');
  await expect(staff).toHaveAttribute('data-clef', 'blank');
  await expect(page.locator('#input-info-box')).toContainText('Select either bass, treble, or both');
  await page.check('#bass-clef-enabled');
  await expect(staff).toHaveAttribute('data-clef', 'bass');
});
