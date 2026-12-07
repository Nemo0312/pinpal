import { expect, type Page } from '@playwright/test';

export const PASSPHRASE = 'correct horse battery staple';

export async function createVault(page: Page, passphrase = PASSPHRASE): Promise<void> {
  await page.goto('./');
  await expect(page.getByText('Create your passphrase')).toBeVisible();
  await page.getByLabel('Passphrase', { exact: true }).fill(passphrase);
  await page.getByLabel('Confirm passphrase').fill(passphrase);
  await page.getByLabel(/I understand/).check();
  await page.getByRole('button', { name: 'Create and open' }).click();
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
}

export async function unlock(page: Page, passphrase = PASSPHRASE): Promise<void> {
  await page.getByLabel('Passphrase').fill(passphrase);
  await page.getByRole('button', { name: 'Unlock' }).click();
}

export async function createPlanBlock(page: Page, name: string): Promise<void> {
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Plan blocks/ }).click();
  await page.getByRole('button', { name: 'New block' }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByRole('button', { name: 'Create block' }).click();
  await expect(page.getByText(name, { exact: true })).toBeVisible();
}

/** Clicks an item in the main navigation bar. */
export async function navigate(page: Page, name: string): Promise<void> {
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name, exact: true })
    .click();
}

/** Draws a small real image in the browser and returns it as PNG bytes. */
export async function makePng(page: Page, color: string): Promise<Buffer> {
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
