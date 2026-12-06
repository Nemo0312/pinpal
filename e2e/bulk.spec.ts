import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { createVault, navigate } from './helpers';

test('foods, meals and exercises are added in bulk after a check, with errors pointed out', async ({
  page,
}) => {
  await createVault(page);
  await navigate(page, 'Nutrition');
  await page.getByRole('link', { name: 'Foods' }).click();
  await page.getByRole('link', { name: 'Bulk add & edit' }).click();
  await expect(page.getByRole('heading', { name: 'File format' })).toBeVisible();

  // A misspelt field is reported with where it is.
  await page
    .getByLabel('Or paste it here')
    .fill('foods:\n  - name: Oats\n    per100g: { protien: 13, carbs: 60, fat: 7 }\n');
  await page.getByRole('button', { name: 'Check file' }).click();
  await expect(page.getByRole('alert')).toContainText(
    'foods[1].per100g: unknown field protien (check the spelling)',
  );

  await page.getByRole('button', { name: 'Use this example in the import box' }).click();
  await page.getByRole('button', { name: 'Check file' }).click();
  const preview = page.getByRole('table', { name: 'What the file changes' });
  await expect(preview.getByRole('row', { name: /^Meals 1 0 0 0$/ })).toBeVisible();
  await expect(page.getByText('New foods: Chicken thigh, skinless, Basmati rice')).toBeVisible();
  await page.getByRole('button', { name: /^Apply \d+ changes$/ }).click();
  await expect(page.getByText(/\d+ entries saved/)).toBeVisible();

  await navigate(page, 'Nutrition');
  await expect(page.getByText('Chicken and rice bowl')).toBeVisible();
  await expect(page.getByText('200 g Chicken thigh, skinless, 75 g Basmati rice')).toBeVisible();
  await navigate(page, 'Training');
  await expect(
    page.getByText('Barbell bench press or Dumbbell bench press, Landmine press'),
  ).toBeVisible();
  await navigate(page, 'Protocol');
  await expect(page.getByRole('link', { name: /Vitamin D3/ })).toBeVisible();

  // The library download is the same format and imports back with nothing to change.
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Bulk add & edit/ }).click();
  await page.getByLabel(/Only entries I added/).check();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'My library (YAML)' }).click();
  const yaml = readFileSync((await (await download).path())!, 'utf8');
  expect(yaml).toContain('- name: Chicken and rice bowl');
  expect(yaml).toContain('food: Basmati rice');
  expect(yaml).toContain('reps: 6-8');
  expect(yaml).toContain('- name: Vitamin D3');
  await page.getByLabel('Or paste it here').fill(yaml);
  await page.getByRole('button', { name: 'Check file' }).click();
  await expect(page.getByRole('button', { name: 'Nothing to change' })).toBeDisabled();
});
