import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { BRAND, literal } from './brand';
import { createVault, navigate } from './helpers';

async function logSleep(page: Page): Promise<void> {
  await page.getByLabel('Hours slept').fill('7.5');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Update' })).toBeVisible();
}

async function openExport(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await expect(page.getByRole('dialog').getByText('This file is not encrypted')).toBeVisible();
}

test('the week exports as CSV and PDF only after the warning is acknowledged', async ({ page }) => {
  await createVault(page);
  await logSleep(page);
  await navigate(page, 'Week');
  await openExport(page);
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('checkbox', { name: /^Photos/ })).not.toBeChecked();
  await expect(dialog.getByRole('button', { name: 'Download' })).toBeDisabled();

  await dialog.getByRole('radio', { name: /^CSV/ }).check();
  await dialog.getByLabel(/I understand/).check();
  const csvDownload = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download' }).click();
  const csv = readFileSync((await (await csvDownload).path())!, 'utf8');
  expect(csv).toContain('Sleep & energy');
  expect(csv).toMatch(/\d{4}-\d{2}-\d{2},7\.5,/);
  expect((await csvDownload).suggestedFilename()).toMatch(
    new RegExp(`^${literal(BRAND.fileSlug)}-.*\\.csv$`),
  );

  await openExport(page);
  await dialog.getByLabel(/I understand/).check();
  const pdfDownload = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download' }).click();
  const pdf = readFileSync((await (await pdfDownload).path())!);
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
});

test('email or share uses the share sheet when the device has one', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { shared?: { name: string; type: string; title?: string } };
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', {
      value: async (data: ShareData) => {
        const file = data.files![0]!;
        w.shared = { name: file.name, type: file.type, title: data.title };
      },
    });
  });
  await createVault(page);
  await navigate(page, 'Progress');
  await openExport(page);
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('radio', { name: /^Markdown/ }).check();
  await dialog.getByLabel(/I understand/).check();
  await dialog.getByRole('button', { name: 'Email or share' }).click();
  await expect(page.getByText('Export shared')).toBeVisible();
  const shared = await page.evaluate(() => (window as unknown as { shared?: unknown }).shared);
  expect(shared).toMatchObject({
    name: expect.stringMatching(/\.md$/),
    type: 'text/markdown',
    title: `${BRAND.name} export`,
  });
});

test('without a share sheet the file downloads and an email draft opens', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: undefined });
    // Record the mailto link instead of handing it to the OS.
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
      if (this.href.startsWith('mailto:')) {
        (window as unknown as { mailto?: string }).mailto = this.href;
        return;
      }
      click.call(this);
    };
  });
  await createVault(page);
  await navigate(page, 'Week');
  await openExport(page);
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('radio', { name: /^JSON/ }).check();
  await dialog.getByLabel(/I understand/).check();
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Email or share' }).click();
  const json = JSON.parse(readFileSync((await (await download).path())!, 'utf8')) as {
    format: string;
    records: Record<string, unknown>;
  };
  expect(json.format).toBe(`${BRAND.storageId}-export`);
  expect(json.records).not.toHaveProperty('settings');
  const mailto = await page.evaluate(() => (window as unknown as { mailto?: string }).mailto);
  expect(mailto).toMatch(/^mailto:\?subject=.*&body=.*Attach/);
  expect(new URL(mailto!).searchParams.get('subject')).toBe(`${BRAND.name} export`);
});
