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
  const report = page.getByRole('link', { name: /Report a problem or suggest something/ });
  await expect(report).toHaveAttribute(
    'href',
    'https://github.com/Nemo0312/rs-planner/issues/new/choose',
  );
  await expect(report).toHaveAttribute('rel', /noopener/);
  await page.getByRole('link', { name: /About/ }).click();
  await expect(page.getByRole('heading', { name: 'About', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/Nemo0312/rs-planner',
  );
});
