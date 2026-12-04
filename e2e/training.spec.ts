import { expect, test, type Page } from '@playwright/test';
import { createPlanBlock, createVault, navigate } from './helpers';

async function pick(page: Page, label: string, search: string, option: RegExp): Promise<void> {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByPlaceholder(/Search or add/).fill(search);
  await page.getByRole('option', { name: option }).click();
}

async function createPushWorkout(page: Page): Promise<void> {
  await navigate(page, 'Training');
  await page.getByRole('button', { name: 'New workout' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill('Push');
  await dialog.getByLabel('Focus (optional)').fill('chest focus');
  await pick(page, 'Exercise 1', 'barbell bench', /^Barbell bench press/);
  await pick(page, 'Alternative 1 for exercise 1', 'incline barbell', /^Incline barbell press/);
  await dialog.getByRole('button', { name: 'Add exercise' }).click();
  await pick(page, 'Exercise 2', 'side delt', /^Side delt raise/);
  await dialog.getByRole('button', { name: 'Add workout' }).click();
  await expect(
    page.getByText('Barbell bench press or Incline barbell press, Side delt raise'),
  ).toBeVisible();
}

async function planPushToday(page: Page): Promise<void> {
  const weekday = await page.evaluate(() =>
    new Date().toLocaleDateString('en-US', { weekday: 'long' }),
  );
  await createPlanBlock(page, 'Block');
  await page.getByRole('button', { name: 'Weekly pattern' }).click();
  await page.getByRole('combobox', { name: `${weekday} workout` }).click();
  await page.getByRole('option', { name: 'Push' }).click();
  await page.getByRole('button', { name: 'Save pattern' }).click();
}

test('a planned workout is logged set by set and builds exercise records', async ({ page }) => {
  await createVault(page);
  await createPushWorkout(page);
  await planPushToday(page);

  await navigate(page, 'Today');
  await expect(page.getByText('Push (chest focus)')).toBeVisible();
  await page.getByRole('link', { name: 'Log workout' }).click();
  await expect(page.getByRole('heading', { name: 'Push' })).toBeVisible();

  const bench = page.getByRole('region', { name: 'Barbell bench press' });
  await expect(bench.getByText('Plan: 3 sets of 8–12 reps')).toBeVisible();
  await expect(bench.getByRole('button', { name: 'Incline barbell press' })).toBeVisible();
  await bench.getByRole('button', { name: 'Add set' }).click();
  await expect(bench.getByLabel('Reps, set 1')).toHaveValue('8');
  await bench.getByLabel('Weight, set 1').fill('135');
  await bench.getByLabel('Reps, set 1').click();
  await bench.getByRole('button', { name: 'Add set' }).click();
  await expect(bench.getByLabel('Weight, set 2')).toHaveValue('135');
  await expect(page.getByRole('timer')).toBeVisible();
  await page.getByRole('timer').getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByText(/2 working sets/)).toBeVisible();
  // The alternative can't be switched once sets are logged against the default.
  await expect(bench.getByRole('button', { name: 'Incline barbell press' })).toBeDisabled();

  await bench.getByRole('link', { name: 'Barbell bench press' }).click();
  await expect(page.getByText('8 × 135 lb').first()).toBeVisible();
  await expect(page.getByText('2 × 8 @ 135 lb')).toBeVisible();
});

test('the week planner changes a single date without touching the pattern', async ({ page }) => {
  await createVault(page);
  await createPushWorkout(page);
  await planPushToday(page);

  await navigate(page, 'Training');
  await expect(page.getByText('Today').locator('..').getByText('Push (chest focus)')).toBeVisible();
  const todayRow = page
    .getByRole('listitem')
    .filter({ hasText: 'Today' })
    .filter({ hasText: 'Push' });
  await todayRow.getByRole('button', { name: 'Change' }).click();
  await page.getByRole('combobox', { name: 'Workout' }).click();
  await page.getByRole('option', { name: 'No workout', exact: true }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('No workout planned')).toBeVisible();
  await expect(page.getByText('changed for this date')).toBeVisible();

  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Push (chest focus)' })).toBeVisible();
});

test('cardio is logged and custom exercises can be added mid-workout', async ({ page }) => {
  await createVault(page);
  await navigate(page, 'Training');
  await page.getByRole('button', { name: 'Log cardio' }).click();
  await pick(page, 'Activity', 'incline', /^Incline walk/);
  await page.getByLabel('Minutes').fill('35');
  await page.getByLabel('Fasted').check();
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Incline walk · 35 min · fasted')).toBeVisible();

  await page.getByRole('link', { name: 'Log a workout anyway' }).click();
  await page.getByRole('combobox', { name: 'Add exercise' }).click();
  await page.getByPlaceholder(/Search or add/).fill('Sled push');
  await page.getByRole('option', { name: /Add custom “Sled push”/ }).click();
  const sled = page.getByRole('region', { name: 'Sled push' });
  await sled.getByRole('button', { name: 'Add set' }).click();
  await expect(sled.getByLabel('Reps, set 1')).toHaveValue('10');

  await page.getByRole('link', { name: 'Back' }).click();
  await page.getByRole('link', { name: 'Exercises' }).click();
  await page.getByLabel('Search exercises').fill('sled');
  await expect(page.getByRole('link', { name: /Sled push.*Custom/ })).toBeVisible();
});
