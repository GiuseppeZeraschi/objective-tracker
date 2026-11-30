// quickstart.md V16 — laptop-first layout; /login, /settings and /reminder must fit a phone.
import { expect, test, type Page } from '@playwright/test';
import { login } from './helpers/auth';
import { OWNER_ID, resetTestUsers, seedObjective } from './helpers/db';

async function hasHorizontalScroll(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
}

test.beforeEach(async () => {
  await resetTestUsers();
});

test('phone screens fit without sideways scrolling', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'android', 'phone-only check');
  await page.goto('/login');
  expect(await hasHorizontalScroll(page)).toBe(false);
  await login(page, undefined, '/settings');
  await expect(page.getByRole('heading', { name: 'Reminders' })).toBeVisible();
  expect(await hasHorizontalScroll(page)).toBe(false);
  await page.goto('/reminder');
  await expect(page.getByRole('heading', { name: "Time to add today's evidence" })).toBeVisible();
  expect(await hasHorizontalScroll(page)).toBe(false);
});

test('laptop screens use the full width', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'laptop-only check');
  const { objectiveId } = await seedObjective(OWNER_ID, 'Layout objective');
  await login(page);
  const table = page.getByRole('table');
  await expect(table).toBeVisible();
  expect((await table.boundingBox())!.width).toBeGreaterThan(900);
  await page.goto(`/objectives/${objectiveId}`);
  // Add evidence and the evidence list sit side by side on a laptop
  const add = await page.getByRole('region', { name: 'Add evidence' }).boundingBox();
  const list = await page.getByRole('heading', { name: /^Evidence/ }).boundingBox();
  expect(add && list && list.x > add.x + add.width - 1).toBe(true);
});
