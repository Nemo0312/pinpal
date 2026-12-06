import { expect, test } from '@playwright/test';
import { createPlanBlock, createVault, navigate } from './helpers';

test('the week view keeps date notes, reviews the days so far and copies forward', async ({
  page,
}) => {
  await createVault(page);
  await createPlanBlock(page, 'Base');
  await navigate(page, 'Today');
  await page.getByLabel('Hours slept').fill('7.5');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Update' })).toBeVisible();

  await navigate(page, 'Week');
  const todayRow = page.getByRole('listitem').filter({ hasText: 'Today' });
  await todayRow.getByRole('button', { name: /^Change/ }).click();
  await page.getByLabel('Note for this date').fill('Deload, light day');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(todayRow.getByText('Deload, light day')).toBeVisible();

  const review = page.getByRole('region', { name: 'Review' });
  await expect(review.getByText('7.5 h sleep (average of 1 day)')).toBeVisible();
  await expect(review.getByText('No weigh-in this week')).toBeVisible();

  await page.getByLabel('Notes for this week').fill('Energy was fine.');
  await page.getByRole('button', { name: 'Save notes' }).click();
  await expect(page.getByText('Week notes saved')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save notes' })).toBeDisabled();

  await page.getByRole('button', { name: 'Copy this week to next week' }).click();
  await expect(page.getByText('Copied to next week')).toBeVisible();
  await expect(page.getByRole('button', { name: 'This week', exact: true })).toBeVisible();
  // Date notes stay with their date; the week's own notes are per week.
  await expect(page.getByText('Deload, light day')).toHaveCount(0);
  await expect(page.getByLabel('Notes for this week')).toHaveValue('');
  await page.getByRole('button', { name: 'This week', exact: true }).click();
  await expect(page.getByLabel('Notes for this week')).toHaveValue('Energy was fine.');
});
