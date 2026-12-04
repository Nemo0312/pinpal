import { expect, test, type Page } from '@playwright/test';
import { createVault, navigate, unlock } from './helpers';

/** Draws a small real image in the browser and returns it as PNG bytes. */
async function makePng(page: Page, color: string): Promise<Buffer> {
  const dataUrl = await page.evaluate((fill) => {
    const canvas = document.createElement('canvas');
    canvas.width = 60;
    canvas.height = 80;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 60, 80);
    return canvas.toDataURL('image/png');
  }, color);
  return Buffer.from(dataUrl.split(',')[1]!, 'base64');
}

async function addCheckIn(page: Page, date: string, weight: string, waist?: string): Promise<void> {
  await page.getByRole('button', { name: 'New check-in' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Date').fill(date);
  await dialog.getByLabel('Weight', { exact: true }).fill(weight);
  if (waist) {
    await dialog.getByLabel('Waist').fill(waist);
  }
  await dialog.getByRole('button', { name: 'Save check-in' }).click();
  await expect(dialog).toHaveCount(0);
}

async function addPhoto(page: Page, date: string, pose: string, color: string): Promise<void> {
  const buffer = await makePng(page, color);
  await page.getByRole('button', { name: 'Add photos' }).click();
  const dialog = page.getByRole('dialog');
  await dialog
    .getByLabel('Photos')
    .setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer });
  await dialog.getByLabel('Date').fill(date);
  await dialog.getByLabel('Pose (optional)').fill(pose);
  await dialog.getByRole('button', { name: 'Add photo' }).click();
  await expect(dialog).toHaveCount(0);
}

test('check-ins with a custom field build a trend chart', async ({ page }) => {
  await createVault(page);
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Tracking fields/ }).click();
  await page.getByRole('button', { name: 'New field' }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('Waist');
  await page.getByRole('combobox', { name: 'Where' }).click();
  await page.getByRole('option', { name: 'Check-ins' }).click();
  await page.getByRole('dialog').getByLabel('Unit (optional)').fill('cm');
  await page.getByRole('button', { name: 'Add field' }).click();

  await navigate(page, 'Progress');
  await expect(page.getByText('No weight recorded yet.')).toBeVisible();
  await addCheckIn(page, '2026-11-30', '180', '84');
  await expect(page.getByText('The chart starts at two check-ins.')).toBeVisible();
  await addCheckIn(page, '2026-12-07', '178.5', '83');

  await expect(page.getByText('Latest 178.5 lb · −1.5 lb since 30 Nov')).toBeVisible();
  await expect(page.getByRole('img', { name: /Weight from 180 lb/ })).toBeVisible();
  await expect(page.getByText('178.5 lb · Waist 83 cm')).toBeVisible();

  await page.getByRole('combobox', { name: 'Measurement' }).click();
  await page.getByRole('option', { name: 'Waist' }).click();
  await expect(page.getByText('Latest 83 cm · −1 cm since 30 Nov')).toBeVisible();
});

test('progress photos are encrypted, viewable, comparable and survive locking', async ({
  page,
}) => {
  await createVault(page);
  await navigate(page, 'Progress');
  await expect(page.getByRole('button', { name: 'Compare' })).toBeDisabled();
  await addPhoto(page, '2026-11-30', 'Front', '#336699');
  await addPhoto(page, '2026-12-07', 'Front', '#996633');

  const first = page.getByRole('img', { name: 'Front, 30 Nov 2026' });
  await expect(first).toBeVisible();
  await expect(page.getByRole('img', { name: 'Front, 7 Dec 2026' })).toBeVisible();

  await page.getByRole('button', { name: 'Compare' }).click();
  const compare = page.getByRole('dialog');
  await expect(compare.getByRole('img')).toHaveCount(2);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Lock', exact: true }).click();
  await unlock(page);
  await navigate(page, 'Progress');
  await expect(page.getByRole('img', { name: 'Front, 30 Nov 2026' })).toBeVisible();

  await page.getByRole('button', { name: 'Open photo: Front, 30 Nov 2026' }).click();
  await page.getByRole('button', { name: 'Delete photo' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('img', { name: 'Front, 30 Nov 2026' })).toHaveCount(0);
  await expect(page.getByRole('img', { name: 'Front, 7 Dec 2026' })).toBeVisible();
});
