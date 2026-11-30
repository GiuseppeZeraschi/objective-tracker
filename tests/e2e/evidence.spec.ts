// US2 — quickstart.md V2 (with evidence), V4, V5, V6, V7
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { login } from './helpers/auth';
import { admin, OWNER_ID, resetTestUsers, seedObjective } from './helpers/db';
import { noisePng, tinyPdf } from './helpers/files';

const HEIC_FIXTURE = fileURLToPath(new URL('./fixtures/sample.heic', import.meta.url));

let objectiveId: string;

test.beforeEach(async ({ page }) => {
  await resetTestUsers();
  ({ objectiveId } = await seedObjective(OWNER_ID, 'Evidence objective'));
  await login(page, undefined, `/objectives/${objectiveId}`);
  await expect(page.getByRole('heading', { name: 'Evidence objective' })).toBeVisible();
});

const evidence = (page: Page) => page.getByRole('list', { name: 'Evidence' });

async function addLink(page: Page, url: string, title = '') {
  await page.getByRole('tab', { name: 'Link' }).click();
  await page.getByRole('textbox', { name: 'Link' }).fill(url);
  if (title) await page.getByLabel(/^Title/).fill(title);
  await page.getByRole('button', { name: 'Add link' }).click();
}

// contracts/ui-routes.md › classifyLink table
const LINKS = [
  ['https://acme.atlassian.net/browse/ECOM-1234', 'Jira ticket', 'ECOM-1234'],
  [
    'https://acme.atlassian.net/jira/software/projects/ECOM/boards/1?selectedIssue=ECOM-77',
    'Jira ticket',
    'ECOM-77',
  ],
  ['https://jira.internal.example.com/browse/OPS-9', 'Jira ticket', 'OPS-9'],
  ['https://bitbucket.org/acme/web-app/pull-requests/482', 'Pull request', 'web-app PR #482'],
  [
    'https://git.example.com/projects/WEB/repos/web-app/pull-requests/15/overview',
    'Pull request',
    'web-app PR #15',
  ],
  ['https://www.figma.com/file/abc', 'Link', 'www.figma.com'],
] as const;

test('V4: links are recognised and titled from the reference', async ({ page }) => {
  for (const [url, badge, title] of LINKS) {
    await page.getByRole('tab', { name: 'Link' }).click();
    await page.getByRole('textbox', { name: 'Link' }).fill(url);
    await expect(page.getByText('Recognised as').getByText(badge)).toBeVisible();
    await page.getByRole('button', { name: 'Add link' }).click();
    await expect(evidence(page).getByRole('link', { name: title })).toBeVisible();
  }
  await expect(evidence(page).getByRole('listitem')).toHaveCount(LINKS.length);
});

test('V4: invalid links are rejected', async ({ page }) => {
  await addLink(page, 'not a url');
  await expect(page.getByText('That is not a valid link.')).toBeVisible();
  await addLink(page, 'ftp://x.com/file');
  await expect(page.getByText('Only http and https links are supported.')).toBeVisible();
});

test('V5: duplicate link warns and saves only if confirmed', async ({ page }) => {
  const url = 'https://acme.atlassian.net/browse/ECOM-1234';
  await addLink(page, url);
  await expect(evidence(page).getByRole('listitem')).toHaveCount(1);

  await addLink(page, url);
  const dialog = page.getByRole('dialog', { name: 'Link already added' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(evidence(page).getByRole('listitem')).toHaveCount(1);

  await page.getByRole('button', { name: 'Add link' }).click();
  await page
    .getByRole('dialog', { name: 'Link already added' })
    .getByRole('button', { name: 'Add anyway' })
    .click();
  await expect(evidence(page).getByRole('listitem')).toHaveCount(2);
});

test('V6: screenshots by file picker, paste and drag-drop; oversize and PDF rejected', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.getByRole('tab', { name: 'Screenshot' }).click();

  // 1. File picker — 6 MB PNG (compressed before upload)
  await page
    .getByLabel('Screenshot file')
    .setInputFiles({
      name: 'big-screenshot.png',
      mimeType: 'image/png',
      buffer: noisePng(6 * 1024 * 1024),
    });
  await expect(page.getByAltText('Preview of the selected screenshot')).toBeVisible();
  await page.getByRole('button', { name: 'Add screenshot' }).click();
  await expect(evidence(page).getByRole('button', { name: 'big-screenshot' })).toBeVisible({
    timeout: 60_000,
  });

  // 2. Paste from clipboard
  await page.getByRole('tab', { name: 'Screenshot' }).click();
  const small = noisePng(50_000).toString('base64');
  await page.evaluate((b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], 'image.png', { type: 'image/png' }));
    document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true }));
  }, small);
  await expect(page.getByAltText('Preview of the selected screenshot')).toBeVisible();
  await page.getByLabel('Title').fill('Pasted screenshot');
  await page.getByRole('button', { name: 'Add screenshot' }).click();
  await expect(evidence(page).getByRole('button', { name: 'Pasted screenshot' })).toBeVisible({
    timeout: 30_000,
  });

  // 3. Drag and drop (HEIC if a fixture is available, otherwise PNG)
  await page.getByRole('tab', { name: 'Screenshot' }).click();
  const heic = existsSync(HEIC_FIXTURE);
  const dropped = heic
    ? { name: 'photo.heic', type: 'image/heic', b64: readFileSync(HEIC_FIXTURE).toString('base64') }
    : { name: 'dropped.png', type: 'image/png', b64: small };
  const dataTransfer = await page.evaluateHandle(({ name, type, b64 }) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], name, { type }));
    return dt;
  }, dropped);
  await page.getByTestId('screenshot-dropzone').dispatchEvent('drop', { dataTransfer });
  await page.getByRole('button', { name: 'Add screenshot' }).click();
  await expect(
    evidence(page).getByRole('button', { name: heic ? 'photo' : 'dropped' }),
  ).toBeVisible({ timeout: 60_000 });

  // Full-size viewer
  await evidence(page).getByRole('button', { name: 'Pasted screenshot' }).click();
  await expect(
    page.getByRole('dialog').getByRole('img', { name: 'Pasted screenshot' }),
  ).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();

  // Rejections
  await page.getByRole('tab', { name: 'Screenshot' }).click();
  await page
    .getByLabel('Screenshot file')
    .setInputFiles({
      name: 'huge.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(12 * 1024 * 1024),
    });
  await expect(page.getByText(/The limit is 10 MB/)).toBeVisible();
  await page
    .getByLabel('Screenshot file')
    .setInputFiles({ name: 'doc.pdf', mimeType: 'application/pdf', buffer: tinyPdf });
  await expect(
    page.getByText(/not a supported image\. Use PNG, JPEG, GIF, WebP or HEIC/),
  ).toBeVisible();
});

test('V7: add, edit and delete a note; newest first', async ({ page }) => {
  await page.getByRole('tab', { name: 'Note' }).click();
  await page.getByLabel('Title').fill('First note');
  await page.getByRole('textbox', { name: 'Note' }).fill('Positive feedback from product.');
  await page.getByRole('button', { name: 'Add note' }).click();
  await expect(evidence(page).getByText('First note')).toBeVisible();

  await page.getByRole('tab', { name: 'Note' }).click();
  await page.getByLabel('Title').fill('Second note');
  await page.getByRole('textbox', { name: 'Note' }).fill('Shipped the migration.');
  await page.getByRole('button', { name: 'Add note' }).click();
  await expect(evidence(page).getByRole('listitem').first()).toContainText('Second note');

  await evidence(page).getByRole('button', { name: 'Edit “First note”' }).click();
  await evidence(page).getByRole('textbox', { name: 'Note' }).fill('Updated feedback text.');
  await evidence(page).getByRole('button', { name: 'Save' }).click();
  await expect(evidence(page).getByText('Updated feedback text.')).toBeVisible();

  await evidence(page).getByRole('button', { name: 'Delete “First note”' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(evidence(page).getByText('First note')).toHaveCount(0);
  await expect(evidence(page).getByRole('listitem')).toHaveCount(1);
});

test('V2: deleting an objective warns about its evidence and removes stored images', async ({
  page,
}) => {
  await addLink(page, 'https://acme.atlassian.net/browse/ECOM-1');
  await page.getByRole('tab', { name: 'Screenshot' }).click();
  await page
    .getByLabel('Screenshot file')
    .setInputFiles({ name: 'shot.png', mimeType: 'image/png', buffer: noisePng(40_000) });
  await page.getByRole('button', { name: 'Add screenshot' }).click();
  await expect(evidence(page).getByRole('listitem')).toHaveCount(2, { timeout: 30_000 });

  const prefix = `${OWNER_ID}/${objectiveId}`;
  expect((await admin!.storage.from('evidence').list(prefix)).data?.length).toBe(2); // image + thumbnail

  await page.getByRole('button', { name: 'Delete', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Delete this objective?' });
  await expect(dialog).toContainText('2 evidence items will also be deleted');
  await dialog.getByRole('button', { name: 'Delete objective' }).click();
  await expect(page).toHaveURL(/\/objectives\?year=/);

  expect((await admin!.storage.from('evidence').list(prefix)).data ?? []).toHaveLength(0);
});
