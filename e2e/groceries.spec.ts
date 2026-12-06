import { expect, test, type Page } from '@playwright/test';
import { createPlanBlock, createVault, navigate } from './helpers';

// A fake key: the API is intercepted below, so nothing reaches Anthropic.
const TEST_API_KEY = 'sk-ant-test-not-a-real-key';

async function choose(page: Page, combobox: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: combobox }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

async function pickFood(page: Page, label: string, search: string, option: RegExp): Promise<void> {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByPlaceholder(/Search or add/).fill(search);
  await page.getByRole('option', { name: option }).click();
}

/** One "Secret lunch" of chicken and rice, planned for today only. */
async function planLunchToday(page: Page): Promise<void> {
  await navigate(page, 'Nutrition');
  await page.getByRole('button', { name: 'New meal' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill('Secret lunch');
  await pickFood(page, 'Food 1', 'chicken breast, skin', /^Chicken breast, skinless/);
  await dialog.getByLabel('Grams of food 1').fill('200');
  await dialog.getByRole('button', { name: 'Add food' }).click();
  await pickFood(page, 'Food 2', 'white rice', /^White rice/);
  await dialog.getByLabel('Grams of food 2').fill('195');
  await dialog.getByRole('button', { name: 'Add meal' }).click();

  await navigate(page, 'More');
  await page.getByRole('link', { name: /Day types & timeline/ }).click();
  const trainingDay = page.getByRole('region', { name: 'Training day' });
  await trainingDay.getByRole('button', { name: 'Add time block' }).click();
  await page.getByRole('combobox', { name: 'Block' }).click();
  await page.getByRole('option', { name: /^Lunch/ }).click();
  await page.getByRole('dialog').getByLabel('Starts').fill('15:00');
  await page.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click();
  await choose(page, 'Meal at 15:00', 'Secret lunch');

  await createPlanBlock(page, 'Block');
  await navigate(page, 'Today');
  await choose(page, 'Today’s day type', 'Training day');
  await navigate(page, 'Nutrition');
  await page.getByRole('link', { name: 'Groceries & prep' }).click();
}

test('the grocery list is in purchase weight and can be ticked off', async ({ page }) => {
  await createVault(page);
  await planLunchToday(page);

  await expect(page.getByText(/1 meal planned/)).toBeVisible();
  const rice = page.getByRole('listitem').filter({ hasText: 'White rice' }).first();
  await expect(rice).toContainText('65 g (0.14 lb)');
  await expect(rice).toContainText('for 195 g cooked');
  const chicken = page.getByRole('listitem').filter({ hasText: 'Chicken breast' }).first();
  await expect(chicken).toContainText('200 g (0.44 lb)');

  await page.getByLabel(/^White rice/).click();
  await expect(page.getByLabel(/^White rice/)).toBeChecked();
  await navigate(page, 'Today');
  await navigate(page, 'Nutrition');
  await page.getByRole('link', { name: 'Groceries & prep' }).click();
  await expect(page.getByLabel(/^White rice/)).toBeChecked();

  await expect(page.getByRole('heading', { name: 'Batch totals' })).toBeVisible();
  await expect(page.getByText('Secret lunch × 1')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Optional: connect an AI helper' })).toBeVisible();
});

test('the optional Claude helper sends only food data and shows the store list', async ({
  page,
}) => {
  let sent: { headers: Record<string, string>; body: Record<string, unknown> } | undefined;
  await page.route('https://api.anthropic.com/**', async (route) => {
    const request = route.request();
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'POST, OPTIONS',
    };
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: cors });
      return;
    }
    sent = { headers: request.headers(), body: request.postDataJSON() as Record<string, unknown> };
    await route.fulfill({
      status: 200,
      headers: { ...cors, 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'msg_test',
        type: 'message',
        role: 'assistant',
        model: 'claude-opus-5-5',
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              sections: [
                {
                  title: 'Meat',
                  items: [{ name: 'Chicken breast', quantity: '1 lb pack', note: 'need 200 g' }],
                },
                {
                  title: 'Grains',
                  items: [{ name: 'White rice', quantity: '1 small bag', note: '' }],
                },
              ],
              notes: ['Check the freezer first.'],
            }),
          },
        ],
        stop_reason: 'end_turn',
        stop_sequence: null,
        usage: { input_tokens: 10, output_tokens: 10 },
      }),
    });
  });

  await createVault(page);
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Settings/ }).click();
  await page.getByLabel('Anthropic API key').fill(TEST_API_KEY);
  await page.getByRole('button', { name: 'Connect' }).click();
  await expect(page.getByText('Connected.')).toBeVisible();

  await planLunchToday(page);
  await page.getByRole('button', { name: 'Make a store list with Claude' }).click();
  const preview = page.getByRole('dialog').getByLabel('Data to be sent');
  await expect(preview).toContainText('"food": "White rice"');
  await expect(preview).not.toContainText('Secret');
  await page.getByRole('dialog').getByRole('button', { name: 'Send' }).click();

  const storeList = page.getByRole('region', { name: 'Store list' });
  await expect(storeList).toContainText('Chicken breast: 1 lb pack · need 200 g');
  await expect(storeList).toContainText('Check the freezer first.');

  expect(sent).toBeDefined();
  // SDK 1.x sends API keys as a bearer token.
  expect(sent!.headers.authorization).toBe(`Bearer ${TEST_API_KEY}`);
  expect(sent!.headers['anthropic-dangerous-direct-browser-access']).toBe('true');
  expect(sent!.headers['anthropic-beta']).toContain('server-side-fallback-2026-07-01');
  expect(sent!.body.model).toBe('claude-opus-5-5');
  expect(sent!.body.fallbacks).toBe('default');
  const bodyText = JSON.stringify(sent!.body);
  expect(bodyText).toContain('Chicken breast, skinless');
  expect(bodyText).not.toContain('Secret lunch');
  expect(bodyText).not.toContain('Training day');
});
