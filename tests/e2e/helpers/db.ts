import { createClient } from '@supabase/supabase-js';

/**
 * Local-only admin client used to reset test data between tests.
 * Requires E2E_SUPABASE_SERVICE_ROLE_KEY (the service_role key printed by `npx supabase status`).
 */
const url = process.env.E2E_SUPABASE_URL ?? 'http://127.0.0.1:54321';
const serviceKey = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY;

if (url.includes('supabase.co')) {
  throw new Error('E2E tests must only run against a local Supabase stack.');
}

export const admin = serviceKey
  ? createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

export const OWNER_ID = '11111111-1111-1111-1111-111111111111';
export const OTHER_ID = '22222222-2222-2222-2222-222222222222';

/** Removes all app data (and stored images) for the seeded test users. */
export async function resetTestUsers() {
  if (!admin)
    throw new Error(
      'Set E2E_SUPABASE_SERVICE_ROLE_KEY to run e2e tests (see `npx supabase status`).',
    );
  for (const userId of [OWNER_ID, OTHER_ID]) {
    const { data: objectives } = await admin.from('objectives').select('id').eq('user_id', userId);
    for (const o of objectives ?? []) {
      const prefix = `${userId}/${o.id}`;
      const { data: files } = await admin.storage.from('evidence').list(prefix);
      if (files?.length)
        await admin.storage.from('evidence').remove(files.map((f) => `${prefix}/${f.name}`));
    }
    await admin.from('review_years').delete().eq('user_id', userId); // cascades objectives + evidence
    await admin.from('push_subscriptions').delete().eq('user_id', userId);
    await admin.from('reminder_settings').delete().eq('user_id', userId);
  }
}

/** Creates a review year + objective directly, for tests that don't exercise the create flow. */
export async function seedObjective(userId: string, title: string) {
  if (!admin) throw new Error('admin client unavailable');
  const year = await admin
    .from('review_years')
    .upsert(
      { user_id: userId, name: '2026/27', starts_on: '2026-04-01', ends_on: '2027-03-31' },
      { onConflict: 'user_id,name' },
    )
    .select()
    .single();
  if (year.error) throw year.error;
  const obj = await admin
    .from('objectives')
    .insert({ user_id: userId, review_year_id: year.data.id, title })
    .select()
    .single();
  if (obj.error) throw obj.error;
  return { yearId: year.data.id as string, objectiveId: obj.data.id as string };
}
