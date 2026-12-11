import { devices, expect, test } from '@playwright/test';
import { BRAND } from './brand';
import { createVault, navigate } from './helpers';

const STEPS = [
  [`Welcome to ${BRAND.name}`, '/'],
  ['Today', '/'],
  ['Week', '/week'],
  ['Protocol', '/protocol'],
  ['Training', '/training'],
  ['Nutrition', '/nutrition'],
  ['Progress', '/progress'],
  ['Back up', '/more'],
  ['Lock', '/more'],
  ['You’re set', '/'],
] as const;

test('the optional tour walks through every screen and can be taken again from More', async ({
  page,
  baseURL,
}) => {
  await createVault(page);
  await expect(page.getByRole('heading', { name: 'New here?' })).toBeVisible();
  await page.getByRole('button', { name: 'Take a quick tour' }).click();

  const card = page.getByRole('dialog');
  for (const [index, [title, route]] of STEPS.entries()) {
    await expect(card.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(card.getByText(`${index + 1} of ${STEPS.length}`)).toBeVisible();
    await expect(page).toHaveURL(new URL(route.slice(1), baseURL).href);
    await card
      .getByRole('button', { name: index === STEPS.length - 1 ? 'Finish' : 'Next' })
      .click();
  }
  await expect(card).toHaveCount(0);
  // Taken once, it isn't offered again on Today.
  await expect(page.getByRole('heading', { name: 'New here?' })).toHaveCount(0);

  await navigate(page, 'More');
  await page.getByRole('button', { name: /Take the tour/ }).click();
  await expect(card.getByRole('heading', { name: `Welcome to ${BRAND.name}` })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(card.getByRole('heading', { name: 'Today', exact: true })).toBeVisible();
  await card.getByRole('button', { name: 'Back' }).click();
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
});

test('"Not now" puts the tour away for good', async ({ page }) => {
  await createVault(page);
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByRole('heading', { name: 'New here?' })).toHaveCount(0);
  await navigate(page, 'Week');
  await navigate(page, 'Today');
  await expect(page.getByRole('heading', { name: 'New here?' })).toHaveCount(0);
});

test.describe('on a phone', () => {
  const { defaultBrowserType: _browser, ...iphone } = devices['iPhone 13'];
  test.use({ ...iphone });

  test('the tour card leaves the highlighted tab visible', async ({ page }) => {
    await createVault(page);
    await page.getByRole('button', { name: 'Take a quick tour' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Next' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Next' }).click();
    const tab = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Week' });
    const [tabBox, cardBox] = await Promise.all([
      tab.boundingBox(),
      page.getByRole('dialog').boundingBox(),
    ]);
    expect(cardBox!.y + cardBox!.height).toBeLessThanOrEqual(tabBox!.y);
  });
});
