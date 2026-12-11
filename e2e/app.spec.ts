import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { BRAND, literal } from './brand';
import { createPlanBlock, createVault, PASSPHRASE, unlock } from './helpers';

test('first run sets up a vault and shows the app', async ({ page }) => {
  await createVault(page);
  await expect(page).toHaveTitle(BRAND.name);
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  await expect(page.getByText('You haven’t made a backup yet')).toBeVisible();
});

test('locks, rejects a wrong passphrase and keeps data across reloads', async ({ page }) => {
  await createVault(page);
  await createPlanBlock(page, 'Winter block');
  await expect(page.getByText('Week 1 of 12')).toBeVisible();

  await page.getByRole('button', { name: 'Lock', exact: true }).click();
  await expect(page.getByText('Locked')).toBeVisible();
  await expect(page.getByText('Winter block')).toHaveCount(0);

  await unlock(page, 'not my passphrase');
  await expect(page.getByRole('alert')).toHaveText('That passphrase is not right.');

  await page.reload();
  await unlock(page);
  await expect(page.getByRole('heading', { name: 'Plan blocks' })).toBeVisible();
  await expect(page.getByText('Winter block')).toBeVisible();
});

test('plan blocks can be extended and ended early', async ({ page }) => {
  await createVault(page);
  await createPlanBlock(page, 'Spring block');
  await page.getByRole('button', { name: 'Extend' }).click();
  await page.getByLabel('Weeks to add').fill('2');
  await page.getByRole('dialog').getByRole('button', { name: 'Extend' }).click();
  await expect(page.getByText('Week 1 of 14')).toBeVisible();

  await page.getByRole('button', { name: 'End early' }).click();
  await page.getByRole('button', { name: 'End block' }).click();
  await expect(page.getByText('Week 1 of 14')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Extend' })).toHaveCount(0);
});

test('custom tracking fields can be added and archived', async ({ page }) => {
  await createVault(page);
  await page.getByRole('link', { name: 'More' }).click();
  await page.getByRole('link', { name: /Tracking fields/ }).click();
  await page.getByRole('button', { name: 'New field' }).click();
  await page.getByLabel('Name').fill('Waist');
  await page.getByLabel('Unit (optional)').fill('cm');
  await expect(page.getByRole('dialog').getByText('Preview')).toBeVisible();
  await page.getByRole('button', { name: 'Add field' }).click();
  await expect(page.getByText('Number (cm)')).toBeVisible();
  await page.getByRole('button', { name: 'Archive' }).click();
  await expect(page.getByText('Archived')).toBeVisible();
});

test('a backup restores on a fresh device', async ({ page, browser }) => {
  await createVault(page);
  await createPlanBlock(page, 'Backed-up block');
  await page.getByRole('link', { name: 'Back' }).click();
  await page.getByRole('link', { name: /Backup & restore/ }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download backup' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(
    new RegExp(`^${literal(BRAND.fileSlug)}-backup-\\d{4}-\\d{2}-\\d{2}\\.json$`),
  );
  const backupPath = await download.path();
  const contents = await readFile(backupPath, 'utf8');
  expect(contents).not.toContain('Backed-up block');

  const fresh = await browser.newContext();
  const other = await fresh.newPage();
  await other.goto('./');
  await other.getByRole('button', { name: 'Restore from a backup instead' }).click();
  await other.getByLabel('Backup file').setInputFiles(backupPath);
  await other.getByLabel('Backup passphrase').fill(PASSPHRASE);
  await other.getByRole('button', { name: 'Restore' }).click();
  await expect(other.getByText('Backed-up block')).toBeVisible();
  await fresh.close();
});

test('works offline once loaded', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Create your passphrase')).toBeVisible();
  await createVault(page);
  await createPlanBlock(page, 'Offline block');
  await context.setOffline(false);
});
