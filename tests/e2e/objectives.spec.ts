// US1 — quickstart.md V1, V2 (without evidence), V3
import { expect, test } from '@playwright/test';
import { login } from './helpers/auth';
import { resetTestUsers } from './helpers/db';
import { defaultYearFor } from '../../src/features/review-years/currentYear';
import { todayIso } from '../../src/lib/dates';

test.beforeEach(async () => {
  await resetTestUsers();
});

test('V1: first sign-in creates the default review year and shows the empty state', async ({
  page,
}) => {
  await login(page);
  const expected = defaultYearFor(todayIso());
  await expect(page.getByRole('heading', { name: 'Add your first objective' })).toBeVisible();
  await expect(page.getByLabel('Review year')).toHaveValue(/.+/);
  await expect(page.getByLabel('Review year').locator('option:checked')).toHaveText(expected.name);
});

test('V2: add, edit and delete an objective', async ({ page }) => {
  await login(page);
  await page.getByRole('link', { name: 'Add objective' }).click();
  await page.getByLabel('Title').fill('Improve checkout performance');
  await page.getByLabel(/Description/).fill('Reduce p95 page load on checkout.');
  await page.getByLabel(/Target date/).fill('2027-02-28');
  await page.getByRole('button', { name: 'Create objective' }).click();

  await expect(page.getByRole('heading', { name: 'Improve checkout performance' })).toBeVisible();
  await expect(page.getByText('Target date: 28 Feb 2027')).toBeVisible();

  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Title').fill('Improve checkout and basket performance');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(
    page.getByRole('heading', { name: 'Improve checkout and basket performance' }),
  ).toBeVisible();

  await page.getByRole('link', { name: '← All objectives' }).click();
  await expect(
    page.getByRole('link', { name: 'Improve checkout and basket performance' }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Improve checkout and basket performance' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete objective' }).click();
  await expect(page.getByRole('heading', { name: 'Add your first objective' })).toBeVisible();
});

test('V2: title is required', async ({ page }) => {
  await login(page, undefined, '/objectives/new');
  await page.getByRole('button', { name: 'Create objective' }).click();
  await expect(page.getByText('Enter a title')).toBeVisible();
});

test('V3: each review year shows only its own objectives', async ({ page }) => {
  await login(page);
  const current = defaultYearFor(todayIso());

  // Objective in the current year
  await page.getByRole('link', { name: 'Add objective' }).click();
  await page.getByLabel('Title').fill('Current year objective');
  await page.getByRole('button', { name: 'Create objective' }).click();
  await expect(page.getByRole('heading', { name: 'Current year objective' })).toBeVisible();

  // Create the previous year
  await page.getByRole('link', { name: 'Years' }).click();
  await page.getByRole('button', { name: 'Add review year' }).click();
  const startYear = Number(current.starts_on.slice(0, 4)) - 1;
  const prevName = `${startYear}/${String((startYear + 1) % 100).padStart(2, '0')}`;
  await page.getByLabel('Name').fill(prevName);
  await page.getByLabel('Starts on').fill(`${startYear}-04-01`);
  await page.getByLabel('Ends on').fill(`${startYear + 1}-03-31`);
  await page.getByRole('button', { name: 'Create' }).click();
  await page.getByRole('link', { name: prevName }).click();

  await expect(page.getByRole('heading', { name: 'Add your first objective' })).toBeVisible();
  await page.getByRole('link', { name: 'Add objective' }).click();
  await page.getByLabel('Title').fill('Last year objective');
  await page.getByRole('button', { name: 'Create objective' }).click();
  await page.getByRole('link', { name: '← All objectives' }).click();

  await expect(page.getByRole('link', { name: 'Last year objective' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Current year objective' })).toHaveCount(0);

  await page.getByLabel('Review year').selectOption({ label: current.name });
  await expect(page.getByRole('link', { name: 'Current year objective' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Last year objective' })).toHaveCount(0);
});

test('overlapping review years are rejected with a friendly message', async ({ page }) => {
  await login(page);
  await expect(page.getByLabel('Review year')).toBeVisible();
  const current = defaultYearFor(todayIso());
  await page.getByRole('link', { name: 'Years' }).click();
  await page.getByRole('button', { name: 'Add review year' }).click();
  await page.getByLabel('Name').fill('Overlap');
  await page.getByLabel('Starts on').fill(current.starts_on);
  await page.getByLabel('Ends on').fill(current.ends_on);
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByText('This review year overlaps another one.')).toBeVisible();
});
