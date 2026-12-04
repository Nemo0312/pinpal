import { expect, test } from '@playwright/test';

test('loads the app shell', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle("RowSpam's Planner");
  await expect(page.getByRole('heading', { name: "RowSpam's Planner" })).toBeVisible();
});
