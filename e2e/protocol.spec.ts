import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { createPlanBlock, createVault, navigate } from './helpers';

async function addItem(page: Page, name: string, strength?: string): Promise<void> {
  await navigate(page, 'Protocol');
  await page.getByRole('button', { name: 'New item' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill(name);
  if (strength) {
    await dialog.getByLabel('Strength amount').fill(strength);
  }
  await dialog.getByRole('button', { name: 'Add item' }).click();
  await page.getByRole('link', { name: new RegExp(name) }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
}

async function chooseOption(page: Page, trigger: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: trigger }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

test('an injectable dose is scheduled, taken from Today, counted against stock and undone', async ({
  page,
}) => {
  await createVault(page);
  await addItem(page, 'Test E', '200');

  await page.getByRole('button', { name: 'Add schedule' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Work it out from a weekly amount' }).click();
  await dialog.getByLabel(/Amount per week/).fill('400');
  // Every day, once a day: 7 times a week comes from the schedule below.
  await expect(dialog.getByText('400 ÷ 7 = 57.143 mg each time')).toBeVisible();
  await dialog.getByRole('button', { name: 'Use 57.143 mg' }).click();
  await expect(dialog.getByLabel('Amount per dose')).toHaveValue('57.143');
  await expect(dialog.getByText('Draw up 0.29 mL (28.6 units on a U-100 syringe)')).toBeVisible();
  await dialog.getByRole('button', { name: 'How dosing works' }).click();
  await expect(page.getByText(/50 mg ÷ 200 mg\/mL = 0\.25 mL/)).toBeVisible();
  await page.keyboard.press('Escape');
  await dialog.getByLabel('Time for dose 1').fill('22:00');
  await dialog.getByRole('button', { name: 'Add schedule' }).click();
  await expect(page.getByText('Every day · 22:00')).toBeVisible();

  await page.getByRole('button', { name: 'Add stock' }).click();
  await page.getByRole('dialog').getByLabel('Size of each').fill('10');
  await page.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText('10 of 10 mL left · about 34 days')).toBeVisible();

  await navigate(page, 'Today');
  const row = page.getByRole('listitem', { name: /^Test E,/ });
  await expect(row).toContainText('0.29 mL');
  await row.getByRole('button', { name: 'Take' }).click();
  await expect(page.getByText('1 of 1 done')).toBeVisible();
  await expect(page.getByRole('listitem', { name: 'Test E, Taken' })).toBeVisible();

  await page.getByRole('link', { name: 'Test E' }).click();
  await expect(page.getByText('9.71 of 10 mL left')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();

  await navigate(page, 'Today');
  await page
    .getByRole('listitem', { name: 'Test E, Taken' })
    .getByRole('button', { name: 'Undo' })
    .click();
  await expect(page.getByText('0 of 1 done')).toBeVisible();
});

test('training-day-only doses follow today’s day type', async ({ page }) => {
  await createVault(page);
  await createPlanBlock(page, 'Block');
  await addItem(page, 'Peptide G');

  await page.getByRole('button', { name: 'Add schedule' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Amount per dose').fill('2');
  await dialog.getByLabel('Dose unit').fill('IU');
  await chooseOption(page, 'Frequency', 'Certain day types');
  await dialog.getByLabel('Training day').check();
  await dialog.getByRole('button', { name: 'Add schedule' }).click();
  await expect(page.getByText('Training day only')).toBeVisible();

  await navigate(page, 'Today');
  await expect(page.getByText('Nothing scheduled today.')).toBeVisible();
  await chooseOption(page, 'Today’s day type', 'Training day');
  await expect(page.getByRole('listitem', { name: /^Peptide G,/ })).toBeVisible();
  await chooseOption(page, 'Today’s day type', 'Rest day');
  await expect(page.getByRole('listitem', { name: /^Peptide G,/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Use weekly pattern' }).click();
  await expect(page.getByText('Nothing scheduled today.')).toBeVisible();
});

test('time blocks can be added to a day type', async ({ page }) => {
  await createVault(page);
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Day types & timeline/ }).click();
  const training = page.getByRole('region', { name: 'Training day' });
  await training.getByRole('button', { name: 'Add time block' }).click();
  await page.getByRole('combobox', { name: 'Block' }).click();
  await page.getByRole('option', { name: /^Gym/ }).click();
  await page.getByRole('dialog').getByLabel('Starts').fill('17:30');
  await page.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click();
  await expect(training.getByText('17:30')).toBeVisible();
  await expect(training.getByText('Gym')).toBeVisible();
});

test('calendar export contains only neutral reminders', async ({ page }) => {
  await createVault(page);
  await addItem(page, 'Secret Compound', '100');
  await page.getByRole('button', { name: 'Add schedule' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Amount per dose').fill('50');
  await dialog.getByLabel('Time for dose 1').fill('08:15');
  await dialog.getByRole('button', { name: 'Add schedule' }).click();

  await page.getByRole('link', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Calendar reminders' }).click();
  await expect(page.getByText('28 reminders.')).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download .ics file' }).click();
  const download = await downloadPromise;
  const ics = await readFile(await download.path(), 'utf8');
  expect(ics).toContain('SUMMARY:Planner reminder');
  expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(28);
  expect(ics).not.toContain('Secret');
  expect(ics).not.toContain('mg');
});
