import { expect, test } from '@playwright/test';
import { BRAND } from './brand';
import { createVault, navigate } from './helpers';

const LINKS = BRAND.links ?? [];

test('the brand’s outside links are on More and About, opening safely in a new tab', async ({
  page,
}) => {
  await createVault(page);
  await navigate(page, 'More');
  for (const { label, url } of LINKS) {
    const link = page.getByRole('link', { name: label });
    await expect(link).toHaveAttribute('href', url);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  }
  await page.getByRole('link', { name: /About/ }).click();
  await expect(page.getByRole('heading', { name: 'About', level: 1 })).toBeVisible();
  for (const { label, url } of LINKS) {
    await expect(page.getByRole('link', { name: label })).toHaveAttribute('href', url);
  }
  // Nothing points back to the app's own repository unless the brand lists it.
  if (!LINKS.some(({ url }) => url.includes('github.com'))) {
    await expect(page.locator('a[href*="github.com"]')).toHaveCount(0);
  }
});
