import { devices, expect, test, type Page } from '@playwright/test';
import { createVault, navigate, unlock } from './helpers';

async function openDashboard(page: Page): Promise<void> {
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Dashboard \(preview\)/ }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
}

function tileLabels(page: Page): Promise<string[]> {
  return page
    .locator('[data-widget]')
    .evaluateAll((tiles) => tiles.map((t) => t.getAttribute('aria-label') ?? ''));
}

test('the dashboard layout is edited, saved, and kept after locking', async ({ page }) => {
  await createVault(page);
  await openDashboard(page);
  expect((await tileLabels(page)).slice(0, 2)).toEqual(['Plan block', 'Workout']);

  await page.getByRole('button', { name: 'Edit layout' }).click();
  await page.getByRole('button', { name: 'Workout', exact: true }).click();
  await page.getByRole('button', { name: 'Earlier' }).click();
  await page.getByRole('button', { name: 'Remove' }).click();
  await page.getByRole('button', { name: 'Add widget' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Workout/ })
    .click();
  await page.getByRole('button', { name: 'Narrower' }).click();
  await expect(page.getByRole('heading', { name: /Workout\s*1 × 1/ })).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('Dashboard saved')).toBeVisible();

  const labels = await tileLabels(page);
  expect(labels[0]).toBe('Plan block');
  expect(labels.at(-1)).toBe('Workout');

  await page.getByRole('button', { name: 'Lock' }).click();
  await unlock(page);
  await openDashboard(page);
  expect(await tileLabels(page)).toEqual(labels);
});

test('cancel throws away layout changes', async ({ page }) => {
  await createVault(page);
  await openDashboard(page);
  const before = await tileLabels(page);
  await page.getByRole('button', { name: 'Edit layout' }).click();
  await page.getByRole('button', { name: 'Macros', exact: true }).click();
  await page.getByRole('button', { name: 'Remove' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  expect(await tileLabels(page)).toEqual(before);
});

test.describe('phone', () => {
  const { defaultBrowserType: _browser, ...iphone } = devices['iPhone 13'];
  test.use({ ...iphone });

  test('the dashboard and its edit controls fit without scrolling sideways', async ({ page }) => {
    await createVault(page);
    await openDashboard(page);
    await page.getByRole('button', { name: 'Edit layout' }).click();
    await page.getByRole('button', { name: 'Doses', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Taller' })).toBeVisible();
    const { scrollWidth, width } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      width: window.innerWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(width);
  });
});
