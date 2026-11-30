import { expect, type Page } from '@playwright/test';

/** Seeded local users — supabase/seed.sql */
export const OWNER = { email: 'owner@example.test', password: 'password123' };
export const OTHER = { email: 'other@example.test', password: 'password123' };

export async function login(page: Page, user = OWNER, next = '/objectives') {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}
