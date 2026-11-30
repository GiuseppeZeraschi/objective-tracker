// US3 — quickstart.md V8
import { expect, test } from '@playwright/test';
import { login } from './helpers/auth';
import { OWNER_ID, resetTestUsers, seedObjective } from './helpers/db';

test('V8: rate an objective, change it, and see it in the overview', async ({ page }) => {
  await resetTestUsers();
  const { objectiveId, yearId } = await seedObjective(OWNER_ID, 'Rated objective');
  await login(page, undefined, `/objectives/${objectiveId}`);

  const progress = page.getByRole('group', { name: 'Progress rating' });
  await expect(page.getByText('Not yet rated').last()).toBeVisible();

  await progress.getByRole('radio', { name: /Achieved/ }).check({ force: true });
  await expect(progress.getByRole('radio', { name: /Achieved/ })).toBeChecked();
  await expect(page.getByText(/Rating updated today/)).toBeVisible();

  await progress.getByRole('radio', { name: /Exceeded/ }).check({ force: true });
  await expect(progress.getByRole('radio', { name: /Exceeded/ })).toBeChecked();

  await page.goto(`/objectives?year=${yearId}`);
  const row = page.getByRole('row', { name: /Rated objective/ });
  await expect(row.getByText('4 – Exceeded')).toBeVisible();
  await expect(row.getByRole('cell').last()).toHaveText('0');

  // Clear back to unrated
  await page.goto(`/objectives/${objectiveId}`);
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.goto(`/objectives?year=${yearId}`);
  await expect(
    page.getByRole('row', { name: /Rated objective/ }).getByText('Not yet rated'),
  ).toBeVisible();
});

test('rating picker is keyboard operable', async ({ page }) => {
  await resetTestUsers();
  const { objectiveId } = await seedObjective(OWNER_ID, 'Keyboard objective');
  await login(page, undefined, `/objectives/${objectiveId}`);
  const progress = page.getByRole('group', { name: 'Progress rating' });
  await progress.getByRole('radio', { name: /Not started/ }).focus();
  await page.keyboard.press('Space');
  await expect(progress.getByRole('radio', { name: /Not started/ })).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(progress.getByRole('radio', { name: /In progress/ })).toBeChecked();
});
