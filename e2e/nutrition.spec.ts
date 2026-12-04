import { expect, test, type Page } from '@playwright/test';
import { createPlanBlock, createVault, navigate } from './helpers';

async function pickFood(page: Page, label: string, search: string, option: RegExp): Promise<void> {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByPlaceholder(/Search or add/).fill(search);
  await page.getByRole('option', { name: option }).click();
}

async function choose(page: Page, combobox: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: combobox }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

test('a meal on the timeline is tracked against targets on Today', async ({ page }) => {
  await createVault(page);

  // Build the meal with live totals.
  await navigate(page, 'Nutrition');
  await page.getByRole('button', { name: 'New meal' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill('Lunch');
  await pickFood(page, 'Food 1', 'chicken breast, skin', /^Chicken breast, skinless/);
  await dialog.getByLabel('Grams of food 1').fill('200');
  await dialog.getByRole('button', { name: 'Add food' }).click();
  await pickFood(page, 'Food 2', 'white rice', /^White rice/);
  await dialog.getByLabel('Grams of food 2').fill('195');
  await expect(dialog.getByText('Total: 50 P · 55 C · 6 F · 473 kcal')).toBeVisible();
  await dialog.getByRole('button', { name: 'Add meal' }).click();

  // Targets for training days.
  const training = page.getByRole('listitem').filter({ hasText: 'Training day' });
  await training.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Protein (g)').fill('320');
  await page.getByLabel('Carbs (g)').fill('384');
  await page.getByLabel('Fat (g)').fill('90');
  await page.getByRole('button', { name: 'Save targets' }).click();
  await expect(page.getByText('320 P · 384 C · 90 F · 3626 kcal')).toBeVisible();

  // Lunch block with the meal on training days, and today is a training day.
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Day types & timeline/ }).click();
  const trainingDay = page.getByRole('region', { name: 'Training day' });
  await trainingDay.getByRole('button', { name: 'Add time block' }).click();
  await page.getByRole('combobox', { name: 'Block' }).click();
  await page.getByRole('option', { name: /^Lunch/ }).click();
  await page.getByRole('dialog').getByLabel('Starts').fill('15:00');
  await page.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click();
  await choose(page, 'Meal at 15:00', 'Lunch');

  await createPlanBlock(page, 'Block');
  await navigate(page, 'Today');
  await choose(page, 'Today’s day type', 'Training day');

  const table = page.getByRole('region', { name: 'Nutrition today' });
  const proteinRow = table.getByRole('row', { name: /Protein/ });
  await expect(proteinRow).toHaveText(/320 g\s*50 g\s*0 g/);

  const lunch = page.getByRole('listitem', { name: 'Lunch, not logged' });
  await lunch.getByRole('button', { name: 'Eaten' }).click();
  await expect(proteinRow).toHaveText(/320 g\s*50 g\s*50 g/);
  await page
    .getByRole('listitem', { name: 'Lunch, Eaten' })
    .getByRole('button', { name: 'Undo' })
    .click();

  await page
    .getByRole('listitem', { name: 'Lunch, not logged' })
    .getByRole('button', { name: 'Changed' })
    .click();
  await page.getByRole('dialog').getByLabel('Grams of food 2').fill('100');
  await page.getByRole('dialog').getByLabel('Note').fill('Smaller portion');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(proteinRow).toHaveText(/320 g\s*50 g\s*48 g/);
  await expect(page.getByText(/Smaller portion/)).toBeVisible();
});

test('the swap calculator matches protein like the reference example', async ({ page }) => {
  await createVault(page);
  await navigate(page, 'Nutrition');
  await pickFood(page, 'Food to replace', 'chicken breast, skin', /^Chicken breast, skinless/);
  await page.getByLabel('Grams').fill('215');
  await pickFood(page, 'Replacement food', 'salmon', /^Salmon/);
  const result = page.getByRole('status');
  await expect(result).toContainText('237 g Salmon, Atlantic, farmed');
  await expect(result).toContainText('fat +26.2 g');
});

test('custom foods show their estimate flag', async ({ page }) => {
  await createVault(page);
  await navigate(page, 'Nutrition');
  await page.getByRole('link', { name: 'Foods' }).click();
  await expect(page.getByText('Whey protein isolate')).toBeVisible();
  await page.getByRole('button', { name: 'New food' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill('Potato gnocchi');
  await dialog.getByLabel('Category (optional)').fill('Carbs');
  await dialog.getByLabel('Protein (g)').fill('3.5');
  await dialog.getByLabel('Carbs (g)').fill('35');
  await dialog.getByLabel('Fat (g)').fill('0.5');
  await dialog.getByLabel('These values are an estimate').check();
  await dialog.getByRole('button', { name: 'Add food' }).click();
  await page.getByLabel('Search foods').fill('gnocchi');
  const row = page
    .getByRole('region', { name: 'Carbs' })
    .getByRole('listitem')
    .filter({ hasText: 'Potato gnocchi' });
  await expect(row).toContainText('3.5 P · 35 C · 0.5 F · 159 kcal');
  await expect(row.getByText('Estimate')).toBeVisible();
  await expect(row.getByText('Custom')).toBeVisible();
});
