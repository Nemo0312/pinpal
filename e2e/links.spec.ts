import { expect, test } from '@playwright/test';
import { createVault, navigate } from './helpers';

test('the source code is linked from More and About, opening safely in a new tab', async ({
  page,
}) => {
  await createVault(page);
  await navigate(page, 'More');
  const more = page.getByRole('link', { name: /Source code on GitHub/ });
  await expect(more).toHaveAttribute('href', 'https://github.com/Nemo0312/rs-planner');
  await expect(more).toHaveAttribute('target', '_blank');
  await expect(more).toHaveAttribute('rel', /noopener/);
  await page.getByRole('link', { name: /About/ }).click();
  await expect(page.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/Nemo0312/rs-planner',
  );
});
