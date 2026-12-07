import { expect, test, type Page } from '@playwright/test';
import { createVault, navigate, unlock } from './helpers';

async function lockAndUnlock(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Lock' }).click();
  await expect(page.getByRole('button', { name: 'Unlock' })).toBeVisible();
  await unlock(page);
}

test('half-typed forms come back after a lock, and closed ones do not', async ({ page }) => {
  // A fake clock lets the idle timer fire: that's what locks the app while a dialog is open.
  await page.clock.install();
  const idleLockAndUnlock = async (): Promise<void> => {
    await page.clock.runFor(6 * 60_000);
    await expect(page.getByRole('button', { name: 'Unlock' })).toBeVisible();
    await unlock(page);
  };
  await createVault(page);

  await navigate(page, 'Progress');
  await page.getByRole('button', { name: 'New check-in' }).click();
  await page.getByRole('dialog').getByLabel('Weight', { exact: true }).fill('181.4');
  await page.getByRole('dialog').getByLabel('Notes (optional)').fill('Morning, before food');
  await idleLockAndUnlock();

  // Same page, so the dialog reopens with what was typed.
  const dialog = page.getByRole('dialog', { name: 'New check-in' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Weight', { exact: true })).toHaveValue('181.4');
  await expect(dialog.getByLabel('Notes (optional)')).toHaveValue('Morning, before food');
  await expect(page.getByText('Brought back what you were typing: New check-in')).toBeVisible();

  // Closing a form without saving drops its draft.
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'New check-in' }).click();
  await page.getByRole('dialog').getByLabel('Weight', { exact: true }).fill('180');
  await page.keyboard.press('Escape');
  await idleLockAndUnlock();
  await expect(page.getByRole('heading', { name: 'Progress' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('with a chosen file, each lock after a change writes an encrypted backup to it', async ({
  page,
}) => {
  // Stand in for the save dialog with a real file handle from the browser's private storage.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'showSaveFilePicker', {
      value: async () =>
        (await navigator.storage.getDirectory()).getFileHandle('auto-backup.json', {
          create: true,
        }),
    });
  });
  const readBackup = (): Promise<string> =>
    page.evaluate(async () => {
      const dir = await navigator.storage.getDirectory();
      return (await (await dir.getFileHandle('auto-backup.json')).getFile()).text();
    });

  await createVault(page);
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Backup & restore/ }).click();
  await page.getByRole('button', { name: 'Choose a backup file' }).click();
  await expect(page.getByText(/Saving to auto-backup\.json/)).toBeVisible();

  await navigate(page, 'Today');
  await page.getByLabel('Hours slept').fill('8');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Update' })).toBeVisible();
  await lockAndUnlock(page);
  const first = JSON.parse(await readBackup()) as { vault: unknown; createdAt: string };
  expect(first.vault).toBeTruthy();
  expect(JSON.stringify(first)).not.toContain('"sleepHours"');

  // Nothing changed: the next lock leaves the file alone.
  await lockAndUnlock(page);
  expect((JSON.parse(await readBackup()) as { createdAt: string }).createdAt).toBe(first.createdAt);
});

test('without file access, a backup downloads when the app locks after a change', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'showSaveFilePicker', { value: undefined });
  });
  await createVault(page);
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Backup & restore/ }).click();
  const option = page.getByLabel('Download a backup file when the app locks');
  await option.click();
  await expect(option).toBeChecked();

  await navigate(page, 'Today');
  await page.getByLabel('Hours slept').fill('6.5');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Update' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Lock' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.json$/);
});

test('a form open when the phone sends the app away is offered back after reopening', async ({
  page,
}) => {
  await createVault(page);
  await navigate(page, 'Progress');
  await page.getByRole('button', { name: 'New check-in' }).click();
  await page.getByRole('dialog').getByLabel('Weight', { exact: true }).fill('182.2');
  // Going to the background saves open forms (the phone may close the app without warning).
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  // The app is reopened from the start, on another page.
  await page.goto('./');
  await unlock(page);
  await expect(page.getByText('Unsaved changes kept: New check-in')).toBeVisible();
  await page.getByRole('button', { name: 'Open' }).click();
  const dialog = page.getByRole('dialog', { name: 'New check-in' });
  await expect(dialog.getByLabel('Weight', { exact: true })).toHaveValue('182.2');
});
