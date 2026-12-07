import { devices, expect, test } from '@playwright/test';
import { createVault, navigate } from './helpers';

const { defaultBrowserType: _browser, ...iphone } = devices['iPhone 13'];
test.use({ ...iphone });

test('phone: no screen scrolls sideways and buttons are big enough to tap', async ({ page }) => {
  await createVault(page);
  const screens = ['Today', 'Week', 'Protocol', 'Training', 'Nutrition', 'Progress', 'More'];
  for (const name of screens) {
    await navigate(page, name);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const { scrollWidth, width, smallButtons } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      width: window.innerWidth,
      smallButtons: [...document.querySelectorAll('button[data-size]')]
        .filter((b) => {
          const r = b.getBoundingClientRect();
          return r.height > 0 && r.height < 36;
        })
        .map((b) => b.textContent),
    }));
    expect(scrollWidth, name).toBeLessThanOrEqual(width);
    expect(smallButtons, name).toEqual([]);
  }
});

test('phone: the home-screen guide shows the iPhone steps and the separate-storage note', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Add to your home screen' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'iPhone or iPad, in Safari' })).toBeVisible();
  await expect(dialog.getByText(/square with an arrow pointing up/)).toBeVisible();
  await expect(
    dialog.getByText('Do this before you start, or bring your data across'),
  ).toBeVisible();
  await dialog.getByText('Steps for other devices').click();
  await expect(dialog.getByRole('heading', { name: 'Android, in Chrome' })).toBeVisible();
});

test('phone: pull-to-refresh is off, so a stray swipe cannot lock the app', async ({ page }) => {
  await page.goto('./');
  expect(
    await page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY),
  ).toBe('none');
});

test('phone: on iPhone the setup screen says to add it to the home screen before starting', async ({
  page,
}) => {
  await page.goto('./');
  await expect(page.getByText('On iPhone or iPad? Add it to your home screen first')).toBeVisible();
  await expect(page.getByText(/keeps its own storage, separate from the browser/)).toBeVisible();
  await page.getByRole('button', { name: 'Show me how' }).click();
  await expect(
    page.getByRole('dialog').getByRole('heading', { name: 'iPhone or iPad, in Safari' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');

  // With a planner already in the browser, the lock screen explains how to move it across.
  await createVault(page);
  await page.getByRole('button', { name: 'Lock' }).click();
  await expect(page.getByText('This planner is stored in this browser only')).toBeVisible();
  await expect(page.getByText(/make a backup here/)).toBeVisible();
});
