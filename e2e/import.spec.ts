import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { createVault, makePng, navigate } from './helpers';

const FIXTURE = join(import.meta.dirname, 'fixtures', 'training-log');

test('a training log folder is previewed, imported once, and adds nothing the second time', async ({
  page,
}) => {
  await createVault(page);
  // Copy the made-up log and give week 2 a picture.
  const folder = join(mkdtempSync(join(tmpdir(), 'rsp-import-')), 'training');
  cpSync(FIXTURE, folder, { recursive: true });
  const pictures = join(folder, 'week-02', 'pictures');
  mkdirSync(pictures);
  writeFileSync(join(pictures, 'front.png'), await makePng(page, '#a0522d'));

  try {
    await navigate(page, 'More');
    await page.getByRole('link', { name: /Import training log/ }).click();
    await page.getByLabel('Training log folder').setInputFiles(folder);
    await expect(page.getByText(/Found 2 weeks: Week 1 · 23 Feb – 1 Mar 2027/)).toBeVisible();

    await page.getByRole('combobox', { name: 'From' }).click();
    await page.getByRole('option', { name: /^Week 2/ }).click();
    await expect(page.getByLabel('Include progress photos (1)')).toBeChecked();
    await page.getByRole('button', { name: 'Preview' }).click();

    const table = page.getByRole('table', { name: 'New records' });
    await expect(table.getByRole('row', { name: 'Compounds and supplements 3' })).toBeVisible();
    await expect(table.getByRole('row', { name: 'Check-ins 1' })).toBeVisible();
    await expect(table.getByRole('row', { name: 'Photos 1' })).toBeVisible();
    await expect(
      page.getByText('Exercises not in the library, added as custom: Mystery move'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Import', exact: true }).click();
    await expect(page.getByRole('status').getByText(/records and 1 photo saved/)).toBeVisible();

    await page.getByRole('button', { name: 'Preview' }).click();
    await expect(page.getByText('Nothing new to add from these weeks.')).toBeVisible();

    await navigate(page, 'Protocol');
    await expect(page.getByRole('link', { name: /Compound X/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Creatine/ })).toBeVisible();
    await navigate(page, 'Progress');
    await expect(page.getByText('178.5 lb').first()).toBeVisible();
  } finally {
    rmSync(join(folder, '..'), { recursive: true, force: true });
  }
});
