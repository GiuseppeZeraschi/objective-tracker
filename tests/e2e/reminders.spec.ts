// US4 on the Android profile (Pixel 7) — settings, pause/resume, /reminder, test reminder.
// Real delivery to a phone is checked manually: quickstart.md V9, V13, V14.
import { expect, test } from '@playwright/test';
import { login } from './helpers/auth';
import { admin, OWNER_ID, resetTestUsers } from './helpers/db';

test.beforeEach(async () => {
  await resetTestUsers();
  const { error } = await admin!.from('push_subscriptions').insert({
    user_id: OWNER_ID,
    endpoint: 'https://fcm.googleapis.com/fcm/send/e2e-test-endpoint',
    p256dh:
      'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U',
    auth: 'tBHItJI5svbpez7KI4CCXg',
    device_label: 'Android – Chrome',
  });
  if (error) throw error;
});

test('Settings lists the registered phone and shows the reminder state', async ({ page }) => {
  await login(page, undefined, '/settings');
  await expect(page.getByRole('heading', { name: 'Reminders' })).toBeVisible();
  await expect(page.getByText('Android – Chrome')).toBeVisible();
  // This test browser itself has no push subscription
  await expect(page.getByText(/Off on this device|Blocked|Not supported/)).toBeVisible();
});

test('pause until a date, then resume', async ({ page }) => {
  await login(page, undefined, '/settings');
  await page.getByLabel(/Resume after/).fill('2099-01-31');
  await page.getByRole('button', { name: 'Pause reminders' }).click();
  await expect(page.getByRole('button', { name: 'Resume reminders' })).toBeVisible();

  const { data } = await admin!
    .from('reminder_settings')
    .select('*')
    .eq('user_id', OWNER_ID)
    .single();
  expect(data).toMatchObject({ paused: true, paused_until: '2099-01-31' });

  await page.getByRole('button', { name: 'Resume reminders' }).click();
  await expect(page.getByRole('button', { name: 'Pause reminders' })).toBeVisible();
  const after = await admin!.from('reminder_settings').select('*').eq('user_id', OWNER_ID).single();
  expect(after.data).toMatchObject({ paused: false, paused_until: null });
});

test('Send test reminder calls the function', async ({ page }) => {
  let called = false;
  await page.route('**/functions/v1/send-test-reminder', async (route) => {
    called = true;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ sent: 1, failed: 0 }),
    });
  });
  await login(page, undefined, '/settings');
  await page.getByRole('button', { name: 'Send test reminder' }).click();
  await expect(page.getByText('Test reminder sent to 1 device')).toBeVisible();
  expect(called).toBe(true);
});

test('Send test reminder explains when no device is registered', async ({ page }) => {
  await page.route('**/functions/v1/send-test-reminder', (route) =>
    route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'no-subscription' }),
    }),
  );
  await login(page, undefined, '/settings');
  await page.getByRole('button', { name: 'Send test reminder' }).click();
  await expect(page.getByText('Enable reminders on your phone first.')).toBeVisible();
});

test('/reminder (opened from a notification) renders on the phone', async ({ page }) => {
  await login(page, undefined, '/reminder');
  await expect(page.getByRole('heading', { name: "Time to add today's evidence" })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reminder settings' })).toBeVisible();
});
