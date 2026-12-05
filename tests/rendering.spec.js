import { expect, test } from '@playwright/test';

async function openStory(page, isMobile) {
  await page.goto('/#year=2021');
  await expect(page.locator('html')).toHaveClass(/is-ready/);
  if (isMobile) await page.locator('#filter-toggle').click();
}

test('year playback updates the year without replacing focused country chips', async ({ page, isMobile }) => {
  await openStory(page, isMobile);
  const playback = page.locator('[data-play="all"]');
  const year = page.locator('#year-out');
  const removeUruguay = page.getByRole('button', { name: 'Remove Uruguay' });
  await playback.click();
  await expect(playback).toHaveAttribute('aria-pressed', 'true');
  const startedAt = await year.textContent();
  await removeUruguay.focus();
  await expect(year).not.toHaveText(startedAt);
  await expect(removeUruguay).toBeFocused();
  await expect(page.locator('#chips .chip')).toHaveCount(2);
  await playback.click();
  await expect(playback).toHaveAttribute('aria-pressed', 'false');
});

test('selection preserves unrelated tables and filters still refresh their data', async ({ page, isMobile }) => {
  await openStory(page, isMobile);
  const map = page.locator('#map-table table');
  const explorer = page.locator('#explorer-table table');
  const mark = (table) => table.evaluate((el) => el.setAttribute('data-original', 'yes'));
  const search = page.locator('#search');
  await mark(map);
  await mark(explorer);
  await search.fill('Argentina');
  await search.press('Enter');
  await expect(page.locator('#chips .chip')).toHaveCount(3);
  await expect(page.locator('#chips')).toContainText('Argentina');
  await expect(map).toHaveAttribute('data-original', 'yes');
  await expect(explorer).toHaveAttribute('data-original', 'yes');

  await page.locator('#factor-picker label').filter({ hasText: 'GDP' }).click();
  await expect(page.locator('#explorer-table caption')).toContainText(/GDP|income/i);
  await expect(explorer).not.toHaveAttribute('data-original', 'yes');
  await expect(map).toHaveAttribute('data-original', 'yes');

  await page.locator('#region-legend [data-region="lac"]').click();
  await expect(page.locator('#map-scope')).toContainText('Selected regions');
  await expect(map).not.toHaveAttribute('data-original', 'yes');
  await expect(page.locator('#map-table tbody tr').first()).toContainText('Latin America & Caribbean');
  await expect(page.locator('#explorer-table tbody tr').first()).toContainText('Latin America & Caribbean');
});
