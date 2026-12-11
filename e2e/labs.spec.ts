import { expect, test, type Page } from '@playwright/test';
import { BRAND_ID } from './brand';
import { createVault, navigate } from './helpers';

async function pick(page: Page, label: string, search: string, option: RegExp): Promise<void> {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByPlaceholder(/Search or add/).fill(search);
  await page.getByRole('option', { name: option }).click();
}

async function addLab(page: Page, name: string, date: string, testosterone: string): Promise<void> {
  await page.getByRole('button', { name: 'New lab results' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill(name);
  await dialog.getByLabel('Date').fill(date);
  await pick(page, 'Biomarker 1', 'total testo', /^Total testosterone/);
  await expect(dialog.getByLabel('Unit 1')).toHaveValue('ng/dL');
  await dialog.getByLabel('Value 1').fill(testosterone);
  await dialog.getByLabel('Range low 1').fill('264');
  await dialog.getByLabel('Range high 1').fill('916');
  await dialog.getByRole('button', { name: 'Save lab' }).click();
  await expect(dialog).toHaveCount(0);
}

test('lab results build a per-biomarker history with the lab’s ranges', async ({ page }) => {
  await createVault(page);
  await navigate(page, 'Progress');
  await addLab(page, 'October panel', '2026-10-01', '650');
  await addLab(page, 'November panel', '2026-11-01', '820');

  await page.getByRole('link', { name: /Total testosterone/ }).click();
  await expect(page.getByRole('heading', { name: 'Total testosterone' })).toBeVisible();
  await expect(page.getByRole('img', { name: /Total testosterone from 650 ng\/dL/ })).toBeVisible();
  await expect(page.getByText('Lab range 264 to 916').first()).toBeVisible();
  await expect(page.getByText('820 ng/dL')).toBeVisible();
});

test('the daily log feeds the progress charts', async ({ page }) => {
  await createVault(page);
  await page.getByLabel('Hours slept').fill('7.5');
  await page.getByRole('radio', { name: '4' }).first().click();
  await page.getByRole('group', { name: 'Energy (1–5)' }).getByRole('radio', { name: '3' }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Update' })).toBeVisible();

  await navigate(page, 'Progress');
  await page.getByRole('combobox', { name: 'Measurement' }).click();
  await page.getByRole('option', { name: 'Sleep', exact: true }).click();
  await expect(page.getByText('7.5 h')).toBeVisible();
  await page.getByRole('combobox', { name: 'Measurement' }).click();
  await page.getByRole('option', { name: 'Energy' }).click();
  await expect(page.getByText('3 of 5')).toBeVisible();
});

test('a level estimate is set up from the reference list with its sources and flags', async ({
  page,
}) => {
  test.skip(
    BRAND_ID !== 'rowspam',
    'Uses the SteroidPlotter reference list of the app’s own brand',
  );
  await createVault(page);
  await navigate(page, 'Protocol');
  await page.getByRole('button', { name: 'New item' }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('Test E');
  await page.getByRole('dialog').getByLabel('Strength amount').fill('200');
  await page.getByRole('dialog').getByRole('button', { name: 'Add item' }).click();
  await page.getByRole('link', { name: /Test E/ }).click();

  // Two logged doses a few days ago.
  for (const when of ['2026-12-01T21:00', '2026-12-02T21:00']) {
    await page.getByRole('button', { name: 'Log extra dose' }).click();
    await page.getByRole('dialog').getByLabel('Dose').fill('100');
    await page.getByRole('dialog').getByLabel('When').fill(when);
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }

  await page.getByRole('button', { name: 'Set up' }).click();
  const dialog = page.getByRole('dialog');
  await pick(page, 'Reference compound', 'suspension', /Testosterone, Suspension/);
  await expect(dialog.getByText('From an animal study')).toBeVisible();
  await pick(page, 'Reference compound', 'enanthate', /^Testosterone, Enanthate/);
  await expect(dialog.getByLabel('Half-life (days)')).toHaveValue('7.19');
  await expect(dialog.getByLabel('Time to peak (days)')).toHaveValue('1.3875');
  await expect(dialog.getByLabel('Bioavailability (%)')).toHaveValue('72');
  await dialog.getByRole('button', { name: 'Save estimate' }).click();

  const section = page.getByRole('region', { name: /Level estimate/ });
  await expect(section.getByText('Estimate', { exact: true })).toBeVisible();
  await expect(section.getByText(/Estimated now: \d+(\.\d)? mg/)).toBeVisible();
  await expect(section.getByRole('img', { name: /Estimated amount of Test E/ })).toBeVisible();
  await expect(
    section.getByText(/Half-life 7\.19 days, time to peak 1\.39 days, bioavailability 72%/),
  ).toBeVisible();
  await expect(
    section.getByText(/SteroidPlotter Data \(gregbarnhurst \(SteroidPlotter\)\)/),
  ).toBeVisible();
  await expect(section.getByText(/only a lab test measures them/)).toBeVisible();
});
