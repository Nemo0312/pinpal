import { expect, test } from '@playwright/test';
import { navigate, PASSPHRASE } from './helpers';

test('the app runs under its content security policy without a single violation', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const violations: string[] = [];
  page.on('console', (message) => {
    if (/Content.Security.Policy|Refused to/i.test(message.text())) violations.push(message.text());
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      console.error(
        `Refused to load: ${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}:${e.columnNumber} ${e.sample}`,
      );
    });
  });

  const response = await page.goto('./');
  const headers = response!.headers();
  expect(headers['content-security-policy']).toContain("script-src 'self'");
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['referrer-policy']).toBe('no-referrer');

  // Sample data covers encryption, schemas, charts, canvas photos and the coach review.
  await page.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE);
  await page.getByLabel('Confirm passphrase').fill(PASSPHRASE);
  await page.getByLabel(/I understand/).check();
  await page.getByLabel(/sample data/).check();
  await page.getByRole('button', { name: 'Create and open' }).click();
  await expect(page.getByText('Sample data added')).toBeVisible({ timeout: 60_000 });

  for (const name of ['Week', 'Training', 'Nutrition', 'Progress']) {
    await navigate(page, name);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  await expect(page.getByRole('button', { name: /Open photo/ }).first()).toBeVisible();
  await navigate(page, 'Protocol');
  await page.getByText('Sample injectable').click();
  await expect(page.getByText(/Estimated now/)).toBeVisible();

  await page.getByRole('button', { name: 'Dark mode' }).click();
  await navigate(page, 'Week');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByLabel(/I understand/)
    .check();
  const download = page.waitForEvent('download');
  await page.getByRole('dialog').getByRole('button', { name: 'Download' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);

  expect(violations).toEqual([]);
});
