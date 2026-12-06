import { expect, test } from '@playwright/test';
import { navigate, PASSPHRASE } from './helpers';

test('a new planner can start with sample data and be wiped to start fresh', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('./');
  await page.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE);
  await page.getByLabel('Confirm passphrase').fill(PASSPHRASE);
  await page.getByLabel(/I understand/).check();
  await page.getByLabel(/sample data/).check();
  await page.getByRole('button', { name: 'Create and open' }).click();
  await expect(page.getByText('Sample data added')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText('You’re looking at sample data')).toBeVisible();
  await expect(page.getByText('You haven’t made a backup yet')).toHaveCount(0);

  await navigate(page, 'Week');
  await expect(
    page.getByRole('region', { name: 'Review' }).getByText(/of \d+ taken/),
  ).toBeVisible();
  await navigate(page, 'Training');
  await expect(page.getByRole('listitem').filter({ hasText: 'chest focus' }).first()).toBeVisible();
  await navigate(page, 'Progress');
  await expect(page.getByText('Start of the sample block')).toBeVisible();
  await expect(page.getByRole('button', { name: /Open photo: Front/ }).first()).toBeVisible();
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Coach reviews/ }).click();
  await expect(page.getByText(/3 suggestions, 3 to decide/)).toBeVisible();

  await navigate(page, 'Today');
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await page.getByRole('button', { name: 'Erase and start' }).click();
  await expect(page.getByText('Create your passphrase')).toBeVisible();
});
