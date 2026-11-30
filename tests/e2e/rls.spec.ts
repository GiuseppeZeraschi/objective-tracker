// quickstart.md V15 — one user can never see another user's objectives, evidence or images.
import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';
import { login, OTHER } from './helpers/auth';
import { admin, OWNER_ID, resetTestUsers, seedObjective } from './helpers/db';
import { noisePng } from './helpers/files';

test("V15: the other user cannot see the owner's data", async ({ page }) => {
  await resetTestUsers();
  const { objectiveId } = await seedObjective(OWNER_ID, 'Owner secret objective');
  const imagePath = `${OWNER_ID}/${objectiveId}/e2e.png`;
  await admin!.storage
    .from('evidence')
    .upload(imagePath, noisePng(1000), { contentType: 'image/png' });
  await admin!.from('evidence_items').insert({
    user_id: OWNER_ID,
    objective_id: objectiveId,
    kind: 'image',
    title: 'Owner screenshot',
    image_path: imagePath,
  });

  // UI: other user sees nothing
  await login(page, OTHER);
  await expect(page.getByText('Owner secret objective')).toHaveCount(0);
  await page.goto(`/objectives/${objectiveId}`);
  await expect(page.getByText('Objective not found.')).toBeVisible();

  // API: direct queries and Storage access are denied by RLS
  const anonKey = process.env.E2E_SUPABASE_ANON_KEY;
  test.skip(!anonKey, 'Set E2E_SUPABASE_ANON_KEY to also check direct API access');
  const client = createClient(process.env.E2E_SUPABASE_URL ?? 'http://127.0.0.1:54321', anonKey!, {
    auth: { persistSession: false },
  });
  await client.auth.signInWithPassword(OTHER);
  const { data: rows } = await client.from('objectives').select('id').eq('id', objectiveId);
  expect(rows).toEqual([]);
  const { data: ev } = await client
    .from('evidence_items')
    .select('id')
    .eq('objective_id', objectiveId);
  expect(ev).toEqual([]);
  const download = await client.storage.from('evidence').download(imagePath);
  expect(download.data).toBeNull();
  const signed = await client.storage.from('evidence').createSignedUrl(imagePath, 60);
  expect(signed.data).toBeNull();
  // Cannot write into another user's folder either
  const upload = await client.storage
    .from('evidence')
    .upload(`${OWNER_ID}/${objectiveId}/evil.png`, noisePng(500), { contentType: 'image/png' });
  expect(upload.error).not.toBeNull();
});
