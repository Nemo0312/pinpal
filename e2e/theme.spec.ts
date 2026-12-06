import { expect, test } from '@playwright/test';
import { createVault, navigate } from './helpers';

test('the theme follows the device until chosen, and the choice holds on the lock screen', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await createVault(page);
  const html = page.locator('html');
  await expect(html).toHaveClass(/\bdark\b/);

  await navigate(page, 'More');
  await page.getByRole('link', { name: /Settings/ }).click();
  await page.getByRole('radio', { name: 'Light' }).click();
  await expect(html).not.toHaveClass(/\bdark\b/);

  // Reloading locks the app; the lock screen keeps the chosen theme from the first paint.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Unlock' })).toBeVisible();
  await expect(html).not.toHaveClass(/\bdark\b/);
  await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute(
    'content',
    '#ffffff',
  );

  await page.emulateMedia({ colorScheme: 'light' });
  await page.evaluate(() => localStorage.setItem('rowspams-planner-theme', 'dark'));
  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);
  expect(await html.evaluate((el) => getComputedStyle(el).colorScheme)).toBe('dark');
});
