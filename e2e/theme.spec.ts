import { expect, test } from '@playwright/test';
import { BRAND } from './brand';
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
  await page.evaluate((key) => localStorage.setItem(key, 'dark'), `${BRAND.storageId}-theme`);
  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);
  expect(await html.evaluate((el) => getComputedStyle(el).colorScheme)).toBe('dark');

  // The toggle in the top bar switches straight between the two.
  await page.getByRole('button', { name: 'Light mode' }).click();
  await expect(html).not.toHaveClass(/\bdark\b/);
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await expect(html).toHaveClass(/\bdark\b/);
});

test('the top-bar toggle switches the theme and Settings shows the choice', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await createVault(page);
  const html = page.locator('html');
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await expect(html).toHaveClass(/\bdark\b/);
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Settings/ }).click();
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
  await page.getByRole('button', { name: 'Light mode' }).click();
  await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked();
  await expect(html).not.toHaveClass(/\bdark\b/);
});
